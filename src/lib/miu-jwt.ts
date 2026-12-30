/**
 * Utilidades JWT para Mi Uniautónoma
 * Firma y validación de tokens propios con RS256.
 *
 * Soporta dos formatos de clave en las variables de entorno:
 * - PEM (PKCS#8 privada / SPKI pública) -> el formato recomendado y el que usa .env.local
 * - JWK (JSON)                          -> compatibilidad con configuraciones antiguas
 */

import {
  SignJWT,
  jwtVerify,
  importJWK,
  importPKCS8,
  exportJWK,
  generateKeyPair,
} from 'jose';
import { createPublicKey } from 'node:crypto';
import type { MiuJWTPayload, MiuRole, MiuPermission, MiuUser } from '@/types/auth';

// ==========================================
// Configuración
// ==========================================

const JWT_ISSUER = 'mi-uniautonoma-pwa' as const;
const JWT_AUDIENCE = 'mi-uniautonoma-pwa' as const;
const JWT_ALGORITHM = 'RS256';

/** Convierte los "\n" literales que a veces quedan en el .env a saltos reales. */
function normalizarPem(valor: string): string {
  return valor.includes('\\n') ? valor.replace(/\\n/g, '\n') : valor;
}

function leerTtl(nombre: string, porDefecto: number): number {
  const valor = Number.parseInt(process.env[nombre] ?? '', 10);
  return Number.isFinite(valor) && valor > 0 ? valor : porDefecto;
}

const ACCESS_TTL = leerTtl('JWT_ACCESS_TOKEN_TTL', 3600);
const REFRESH_TTL = leerTtl('JWT_REFRESH_TOKEN_TTL', 604800);

// ==========================================
// Material de claves (cacheado siempre)
// ==========================================

export interface KeyMaterial {
  /** Clave privada lista para firmar. */
  privateKey: CryptoKey;
  /** Clave pública en formato JWK, ya con kid/alg/use para el endpoint JWKS. */
  publicJwk: JsonWebKey;
  /** Identificador de la clave publicado en el header de cada token. */
  kid: string;
  /** true si se generó un par efímero por falta de configuración. */
  efimera: boolean;
}

// Se cachea la promesa, no el resultado: así dos peticiones simultáneas no generan
// dos pares distintos. En desarrollo esto también evita que cada request firme con
// una clave nueva y la validación falle con "signature verification failed".
let materialCache: Promise<KeyMaterial> | null = null;

function conMetadatos(jwk: JsonWebKey, kid: string): JsonWebKey {
  return { ...jwk, kid, alg: JWT_ALGORITHM, use: 'sig' } as JsonWebKey;
}

async function generarMaterialEfimero(kid: string): Promise<KeyMaterial> {
  console.warn(
    '[MIU-JWT] JWT_PRIVATE_KEY / JWT_PUBLIC_KEY no configuradas o inválidas. ' +
      'Se generan claves efímeras SOLO para desarrollo: los tokens dejarán de ser ' +
      'válidos al reiniciar el servidor. NO USAR EN PRODUCCIÓN.'
  );

  const { publicKey, privateKey } = await generateKeyPair(JWT_ALGORITHM, {
    extractable: true,
    modulusLength: 2048,
  });

  const publicJwk = conMetadatos(await exportJWK(publicKey), kid);

  return {
    privateKey: privateKey as CryptoKey,
    publicJwk,
    kid,
    efimera: true,
  };
}

async function cargarMaterial(): Promise<KeyMaterial> {
  const kid = process.env.JWT_KEY_ID?.trim() || 'miu-1';
  const privada = process.env.JWT_PRIVATE_KEY?.trim() ?? '';
  const publica = process.env.JWT_PUBLIC_KEY?.trim() ?? '';

  if (!privada || !publica) {
    return generarMaterialEfimero(kid);
  }

  try {
    // Formato JWK: el valor es un objeto JSON.
    if (privada.startsWith('{')) {
      const jwkPrivada = JSON.parse(privada) as Record<string, unknown>;
      const jwkPublica = JSON.parse(publica) as JsonWebKey;
      const privateKey = (await importJWK(jwkPrivada, JWT_ALGORITHM)) as CryptoKey;

      return {
        privateKey,
        publicJwk: conMetadatos(jwkPublica, kid),
        kid,
        efimera: false,
      };
    }

    // Formato PEM: se importa con PKCS#8 (privada) y SPKI (pública).
    const pemPrivada = normalizarPem(privada);
    const pemPublica = normalizarPem(publica);

    const privateKey = (await importPKCS8(pemPrivada, JWT_ALGORITHM)) as CryptoKey;
    const jwkPublica = createPublicKey(pemPublica).export({ format: 'jwk' }) as JsonWebKey;

    return {
      privateKey,
      publicJwk: conMetadatos(jwkPublica, kid),
      kid,
      efimera: false,
    };
  } catch (error) {
    console.error('[MIU-JWT] No se pudieron cargar las claves configuradas:', error);
    return generarMaterialEfimero(kid);
  }
}

export function getKeyMaterial(): Promise<KeyMaterial> {
  if (!materialCache) {
    materialCache = cargarMaterial().catch((error) => {
      // No dejar cacheado un rechazo: el siguiente request reintenta.
      materialCache = null;
      throw error;
    });
  }
  return materialCache;
}

/** Invalida el cache de claves (útil en pruebas o tras rotar el .env). */
export function resetKeyMaterial(): void {
  materialCache = null;
}

// ==========================================
// Firma de Tokens
// ==========================================

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: number;
  refreshExpiresAt: number;
  sessionId: string;
}

export async function signTokenPair(user: MiuUser): Promise<TokenPair> {
  const { privateKey, kid } = await getKeyMaterial();

  const ahora = Math.floor(Date.now() / 1000);
  const sessionId = crypto.randomUUID();

  // El refresh token no repite la foto: se recalcula al renovar.
  // Así el payload es más pequeño y la cookie final cabe en el navegador.
  const base = {
    iss: JWT_ISSUER,
    sub: user.id,
    aud: JWT_AUDIENCE,
    email: user.email,
    name: user.name,
    hd: user.hd,
    roles: user.roles,
    sid: sessionId,
    iat: ahora,
  };

  const accessPayload: MiuJWTPayload = {
    ...base,
    picture: user.picture,
    permissions: user.permissions,
    typ: 'access',
    exp: ahora + ACCESS_TTL,
    jti: crypto.randomUUID(),
  };

  const refreshPayload: MiuJWTPayload = {
    ...base,
    permissions: user.permissions,
    typ: 'refresh',
    exp: ahora + REFRESH_TTL,
    jti: crypto.randomUUID(),
  };

  const [accessToken, refreshToken] = await Promise.all([
    new SignJWT(accessPayload)
      .setProtectedHeader({ alg: JWT_ALGORITHM, kid, typ: 'JWT' })
      .sign(privateKey),
    new SignJWT(refreshPayload)
      .setProtectedHeader({ alg: JWT_ALGORITHM, kid, typ: 'JWT' })
      .sign(privateKey),
  ]);

  return {
    accessToken,
    refreshToken,
    accessExpiresAt: (ahora + ACCESS_TTL) * 1000,
    refreshExpiresAt: (ahora + REFRESH_TTL) * 1000,
    sessionId,
  };
}

export async function signAccessToken(user: MiuUser, sessionId: string): Promise<string> {
  const { privateKey, kid } = await getKeyMaterial();
  const ahora = Math.floor(Date.now() / 1000);

  const payload: MiuJWTPayload = {
    iss: JWT_ISSUER,
    sub: user.id,
    aud: JWT_AUDIENCE,
    email: user.email,
    name: user.name,
    picture: user.picture,
    hd: user.hd,
    roles: user.roles,
    permissions: user.permissions,
    sid: sessionId,
    typ: 'access',
    iat: ahora,
    exp: ahora + ACCESS_TTL,
    jti: crypto.randomUUID(),
  };

  return new SignJWT(payload)
    .setProtectedHeader({ alg: JWT_ALGORITHM, kid, typ: 'JWT' })
    .sign(privateKey);
}

// ==========================================
// Validación de Tokens
// ==========================================

export interface ValidationResult {
  payload: MiuJWTPayload;
  isAccessToken: boolean;
  isRefreshToken: boolean;
}

/** Lee el header del JWT con un error legible si el token está mal formado. */
function leerHeader(token: string): { kid?: string; alg?: string } {
  const partes = token.split('.');
  if (partes.length !== 3 || !partes[0]) {
    throw new Error('Formato de token inválido: se esperaban 3 segmentos separados por punto');
  }

  try {
    return JSON.parse(Buffer.from(partes[0], 'base64url').toString('utf8'));
  } catch {
    throw new Error('Formato de token inválido: el header no es JSON base64url');
  }
}

export async function validateMiuToken(token: string): Promise<ValidationResult> {
  const header = leerHeader(token);
  const { publicJwk, kid } = await getKeyMaterial();

  if (header.alg !== JWT_ALGORITHM) {
    throw new Error(`Algoritmo no permitido: ${header.alg ?? 'desconocido'}`);
  }

  if (header.kid && header.kid !== kid) {
    throw new Error(`Clave desconocida (kid=${header.kid}); la clave activa es ${kid}`);
  }

  const key = (await importJWK(publicJwk as Record<string, unknown>, JWT_ALGORITHM)) as CryptoKey;

  const { payload } = await jwtVerify(token, key, {
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    clockTolerance: 30,
  });

  const miuPayload = payload as MiuJWTPayload;

  return {
    payload: miuPayload,
    isAccessToken: miuPayload.typ === 'access',
    isRefreshToken: miuPayload.typ === 'refresh',
  };
}

export async function validateAccessToken(token: string): Promise<MiuJWTPayload> {
  const resultado = await validateMiuToken(token);
  if (!resultado.isAccessToken) {
    throw new Error('El token recibido no es un access token');
  }
  return resultado.payload;
}

export async function validateRefreshToken(token: string): Promise<MiuJWTPayload> {
  const resultado = await validateMiuToken(token);
  if (!resultado.isRefreshToken) {
    throw new Error('El token recibido no es un refresh token');
  }
  return resultado.payload;
}

// ==========================================
// Utilidades
// ==========================================

export function decodeTokenUnsafe(token: string): MiuJWTPayload | null {
  try {
    const [, payloadB64] = token.split('.');
    if (!payloadB64) return null;
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    return payload as MiuJWTPayload;
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string, bufferSeconds = 60): boolean {
  const payload = decodeTokenUnsafe(token);
  if (!payload?.exp) return true;
  return payload.exp < Math.floor(Date.now() / 1000) + bufferSeconds;
}

export function getTokenExpiry(token: string): number | null {
  const payload = decodeTokenUnsafe(token);
  return payload?.exp ? payload.exp * 1000 : null;
}

/** Reconstruye el usuario de dominio a partir del payload de un token válido. */
export function userFromPayload(payload: MiuJWTPayload, lastLoginAt: string): MiuUser {
  return {
    id: payload.sub,
    email: payload.email,
    name: payload.name,
    picture: payload.picture,
    hd: payload.hd,
    roles: payload.roles,
    permissions: payload.permissions,
    lastLoginAt,
  };
}

// ==========================================
// Permisos por rol
// ==========================================

export function getDefaultPermissions(roles: MiuRole[]): MiuPermission[] {
  const base: MiuPermission[] = [
    'profile:read',
    'carnet:read',
    'horario:read',
    'noticias:read',
    'servicios:read',
    'servicios:launch',
    'mapa:read',
    'evaluacion:read',
    'bienestar:read',
    'tramites:read',
  ];

  if (roles.includes('aspirante')) {
    base.push('inscripcion:read', 'inscripcion:write', 'onboarding:read');
  }

  if (roles.includes('docente')) {
    base.push('tramites:write');
  }

  if (roles.includes('admin') || roles.includes('superadmin')) {
    base.push(
      'admin:users:read',
      'admin:users:write',
      'admin:roles:read',
      'admin:roles:write',
      'audit:read'
    );
  }

  return base;
}

// ==========================================
// Endpoint JWKS
// ==========================================

export async function getAllPublicJWKs(): Promise<JsonWebKey[]> {
  const { publicJwk } = await getKeyMaterial();
  return [publicJwk];
}

/** Clave pública activa, en formato JWK. */
export async function getPublicJWK(): Promise<JsonWebKey> {
  const { publicJwk } = await getKeyMaterial();
  return publicJwk;
}

export async function buildJWKSResponse(): Promise<{ keys: JsonWebKey[] }> {
  return { keys: await getAllPublicJWKs() };
}
