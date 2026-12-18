/**
 * Token Vault - Almacenamiento seguro de la sesión en cookies HttpOnly.
 *
 * Diseño:
 * - El contenido cifrado guarda SOLO los dos tokens (access y refresh).
 *   El usuario, los permisos y las expiraciones se reconstruyen desde el payload
 *   del JWT, que ya va firmado: así no se duplica información ni se desincroniza.
 * - El sobre es binario (versión + IV + expiración + ciphertext) y se codifica
 *   UNA sola vez en base64url. Antes se codificaba dos veces (base64 del
 *   ciphertext dentro de un JSON que luego se volvía a codificar), lo que inflaba
 *   el valor ~78% y hacía que la cookie superara el límite de 4096 bytes que
 *   impone el navegador, que la descartaba en silencio.
 * - Si aun así el valor no cabe en una cookie, se trocea en `miu_session.0`,
 *   `miu_session.1`, ... y se guarda el número de trozos en `miu_session.c`.
 */

import {
  encodeBase64urlNoPadding,
  decodeBase64urlIgnorePadding,
} from '@oslojs/encoding';
import type { NextResponse } from 'next/server';
import { decodeTokenUnsafe } from './miu-jwt';
import type { MiuSession, MiuUser } from '@/types/auth';

// ==========================================
// Configuración
// ==========================================

const ALGORITHM = 'AES-GCM';
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

/** Versión del formato binario del sobre. */
const VAULT_VERSION = 2;

/** Tamaño máximo de valor por cookie. Los navegadores rechazan > 4096 bytes. */
const MAX_COOKIE_BYTES = 3800;

/** Número máximo de trozos que aceptamos leer (protege contra abuso). */
const MAX_CHUNKS = 8;

export const SESSION_COOKIE_NAME = 'miu_session';
/** Cookie que indica cuántos trozos componen la sesión. */
export const SESSION_COOKIE_COUNT = 'miu_session.c';

// ==========================================
// Clave maestra
// ==========================================

let claveAesCache: Promise<CryptoKey> | null = null;

function leerClaveMaestra(): Uint8Array {
  const b64 = process.env.TOKEN_VAULT_MASTER_KEY?.trim();
  if (!b64) {
    throw new Error('TOKEN_VAULT_MASTER_KEY no configurada');
  }

  const bytes = decodeBase64urlIgnorePadding(b64.replace(/\+/g, '-').replace(/\//g, '_'));

  if (bytes.byteLength !== 32) {
    throw new Error(
      `TOKEN_VAULT_MASTER_KEY debe ser de 32 bytes (se recibieron ${bytes.byteLength})`
    );
  }

  return bytes;
}

/**
 * Importa la clave maestra como clave AES-GCM.
 *
 * No se deriva por usuario a propósito: la clave maestra ya son 32 bytes
 * aleatorios y derivar con PBKDF2 en cada petición añadía ~100 ms de CPU sin
 * aportar seguridad real, porque el salt y el IV ya viajan dentro del sobre.
 */
function getClaveAes(): Promise<CryptoKey> {
  if (!claveAesCache) {
    claveAesCache = crypto.subtle
      .importKey('raw', leerClaveMaestra() as BufferSource, { name: ALGORITHM }, false, [
        'encrypt',
        'decrypt',
      ])
      .catch((error) => {
        claveAesCache = null;
        throw error;
      });
  }
  return claveAesCache;
}

// ==========================================
// Sobre binario
// ==========================================

/**
 * Layout:
 *   [0]        versión (1 byte)
 *   [1..13)    IV (12 bytes)
 *   [13..21)   expiración en ms (uint64 big-endian)
 *   [21..]     ciphertext + auth tag (AES-GCM)
 */
function empaquetarSobre(iv: Uint8Array, exp: number, ciphertext: Uint8Array): Uint8Array {
  const sobre = new Uint8Array(1 + IV_LENGTH + 8 + ciphertext.byteLength);
  const vista = new DataView(sobre.buffer);

  sobre[0] = VAULT_VERSION;
  sobre.set(iv, 1);
  vista.setBigUint64(1 + IV_LENGTH, BigInt(exp), false);
  sobre.set(ciphertext, 1 + IV_LENGTH + 8);

  return sobre;
}

interface SobreAbierto {
  iv: Uint8Array;
  exp: number;
  ciphertext: Uint8Array;
}

function desempaquetarSobre(valor: string): SobreAbierto {
  const bytes = decodeBase64urlIgnorePadding(valor);

  if (bytes.byteLength < 1 + IV_LENGTH + 8 + AUTH_TAG_LENGTH) {
    throw new Error('Sobre de sesión demasiado corto');
  }

  if (bytes[0] !== VAULT_VERSION) {
    throw new Error(`Versión de sobre no soportada: ${bytes[0]}`);
  }

  const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  return {
    iv: bytes.slice(1, 1 + IV_LENGTH),
    exp: Number(vista.getBigUint64(1 + IV_LENGTH, false)),
    ciphertext: bytes.slice(1 + IV_LENGTH + 8),
  };
}

// ==========================================
// Contenido cifrado
// ==========================================

/** Único contenido que se guarda: los tokens. Todo lo demás se deriva de ellos. */
interface ContenidoSesion {
  accessToken: string;
  refreshToken: string;
}

function construirSesion(contenido: ContenidoSesion): MiuSession | null {
  const accessPayload = decodeTokenUnsafe(contenido.accessToken);
  const refreshPayload = decodeTokenUnsafe(contenido.refreshToken);

  if (!accessPayload || !refreshPayload) return null;

  const usuario: MiuUser = {
    id: accessPayload.sub,
    email: accessPayload.email,
    name: accessPayload.name,
    picture: accessPayload.picture,
    hd: accessPayload.hd,
    roles: accessPayload.roles,
    permissions: accessPayload.permissions,
    lastLoginAt: new Date(accessPayload.iat * 1000).toISOString(),
  };

  return {
    user: usuario,
    accessToken: contenido.accessToken,
    refreshToken: contenido.refreshToken,
    accessExpiresAt: accessPayload.exp * 1000,
    refreshExpiresAt: refreshPayload.exp * 1000,
    sessionId: accessPayload.sid,
  };
}

// ==========================================
// Encriptación / Desencriptación
// ==========================================

/** Cifra la sesión y devuelve el valor listo para la cookie (base64url). */
export async function encryptSession(session: MiuSession): Promise<string> {
  const clave = await getClaveAes();
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));

  const contenido: ContenidoSesion = {
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
  };

  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: ALGORITHM, iv: iv as BufferSource },
      clave,
      new TextEncoder().encode(JSON.stringify(contenido)) as BufferSource
    )
  );

  const sobre = empaquetarSobre(iv, session.refreshExpiresAt, ciphertext);
  return encodeBase64urlNoPadding(sobre);
}

/** Descifra el valor de la cookie. Devuelve null si es inválido o expirado. */
export async function decryptSession(valorCookie: string): Promise<MiuSession | null> {
  try {
    const { iv, exp, ciphertext } = desempaquetarSobre(valorCookie);

    if (exp < Date.now()) {
      return null;
    }

    const clave = await getClaveAes();

    // AES-GCM valida el auth tag: si el contenido fue alterado, esto lanza.
    const plano = await crypto.subtle.decrypt(
      { name: ALGORITHM, iv: iv as BufferSource },
      clave,
      ciphertext as BufferSource
    );
    const contenido = JSON.parse(new TextDecoder().decode(plano)) as ContenidoSesion;

    if (typeof contenido.accessToken !== 'string' || typeof contenido.refreshToken !== 'string') {
      console.warn('[TokenVault] Contenido de sesión inválido');
      return null;
    }

    return construirSesion(contenido);
  } catch (error) {
    // No se loguea el valor de la cookie (dato sensible).
    console.warn('[TokenVault] No se pudo descifrar la sesión:', (error as Error).message);
    return null;
  }
}

/** Comprueba la expiración sin descifrar (el campo exp va en claro en el sobre). */
export function isSessionExpired(valorCookie: string): boolean {
  try {
    return desempaquetarSobre(valorCookie).exp < Date.now();
  } catch {
    return true;
  }
}

// ==========================================
// Troceado de cookie
// ==========================================

export interface CookieTrozo {
  name: string;
  value: string;
}

/**
 * Reparte el valor cifrado en tantas cookies como haga falta.
 * Con el formato actual (solo tokens) normalmente basta un trozo.
 */
export function trocearSesion(valor: string): CookieTrozo[] {
  if (valor.length <= MAX_COOKIE_BYTES) {
    return [{ name: SESSION_COOKIE_NAME, value: valor }];
  }

  const trozos: CookieTrozo[] = [];
  for (let i = 0; i < valor.length; i += MAX_COOKIE_BYTES) {
    trozos.push({
      name: `${SESSION_COOKIE_NAME}.${i / MAX_COOKIE_BYTES}`,
      value: valor.slice(i, i + MAX_COOKIE_BYTES),
    });
  }

  if (trozos.length > MAX_CHUNKS) {
    throw new Error(
      `La sesión requiere ${trozos.length} cookies y el máximo es ${MAX_CHUNKS}. ` +
        'Revisa qué se está guardando dentro del token.'
    );
  }

  return trozos;
}

/**
 * Reconstruye el valor de la sesión desde un mapa de cookies.
 * Acepta el formato troceado y el de una sola cookie.
 */
export function unirSesion(cookies: Record<string, string | undefined>): string | null {
  const total = Number.parseInt(cookies[SESSION_COOKIE_COUNT] ?? '', 10);

  if (Number.isFinite(total) && total > 0) {
    if (total > MAX_CHUNKS) return null;

    let unido = '';
    for (let i = 0; i < total; i += 1) {
      const trozo = cookies[`${SESSION_COOKIE_NAME}.${i}`];
      if (!trozo) return null;
      unido += trozo;
    }
    return unido;
  }

  return cookies[SESSION_COOKIE_NAME] ?? null;
}

/** Nombres de todas las cookies de sesión, para poder borrarlas. */
export function nombresCookiesSesion(valorActual?: string | null): string[] {
  const nombres = [SESSION_COOKIE_NAME, SESSION_COOKIE_COUNT];
  const trozos = valorActual ? trocearSesion(valorActual).length : MAX_CHUNKS;

  for (let i = 0; i < trozos; i += 1) {
    nombres.push(`${SESSION_COOKIE_NAME}.${i}`);
  }

  return nombres;
}

/**
 * Lista de cookies que hay que escribir para persistir una sesión.
 * Incluye `miu_session.c` solo cuando la sesión va troceada.
 */
export function construirCookiesSesion(valor: string): CookieTrozo[] {
  const trozos = trocearSesion(valor);

  if (trozos.length > 1) {
    return [...trozos, { name: SESSION_COOKIE_COUNT, value: String(trozos.length) }];
  }

  return trozos;
}

// ==========================================
// Cookie Options
// ==========================================

export function getCookieOptions(isHttps: boolean) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  } as const;
}

// ==========================================
// Lectura desde cabeceras y desde next/headers
// ==========================================

export function parseCookieHeader(header: string): Record<string, string> {
  const cookies: Record<string, string> = {};

  for (const parte of header.split(';')) {
    const [nombre, ...resto] = parte.trim().split('=');
    if (nombre && resto.length) {
      cookies[nombre] = resto.join('=');
    }
  }

  return cookies;
}

/** Obtiene la sesión a partir de la cabecera `Cookie` completa. */
export async function getSessionFromCookie(
  cookieHeader: string | null
): Promise<MiuSession | null> {
  if (!cookieHeader) return null;

  const valor = unirSesion(parseCookieHeader(cookieHeader));
  if (!valor) return null;

  return decryptSession(valor);
}

/** Obtiene la sesión a partir del `cookies()` de `next/headers`. */
export async function getSessionFromCookieStore(store: {
  get(name: string): { value: string } | undefined;
}): Promise<MiuSession | null> {
  const mapa: Record<string, string | undefined> = {};
  for (const nombre of nombresCookiesSesion()) {
    mapa[nombre] = store.get(nombre)?.value;
  }

  const valor = unirSesion(mapa);
  if (!valor) return null;

  return decryptSession(valor);
}

/** Invalida el cache de la clave AES (pruebas o rotación en caliente). */
export function resetClaveAes(): void {
  claveAesCache = null;
}

/**
 * Borra todas las cookies de sesión de una respuesta.
 * Necesario porque la sesión puede estar repartida en varios trozos.
 */
export function limpiarCookiesSesion(response: NextResponse, isHttps: boolean): void {
  for (const nombre of nombresCookiesSesion()) {
    response.cookies.set({
      name: nombre,
      value: '',
      httpOnly: true,
      secure: isHttps,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
  }
}
