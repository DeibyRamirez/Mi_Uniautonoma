/**
 * Proxy (antes `middleware`) - Validación de sesión en cada request.
 *
 * Next.js 16 renombró la convención `middleware` a `proxy` y la función debe
 * llamarse `proxy`. El proxy siempre corre en el runtime de Node.js, así que
 * puede usar `node:crypto` a través de `miu-jwt`.
 *
 * Soporta DOS tipos de sesión:
 * 1. Producción: miu_session (JWT RS256 cifrado con AES-256-GCM, opcionalmente troceado)
 * 2. Demo/Legacy: miu_demo_session (base64 simple, compatibilidad)
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  getSessionFromCookie,
  encryptSession,
  construirCookiesSesion,
  getCookieOptions,
  parseCookieHeader,
} from '@/lib/token-vault';
import {
  validateAccessToken,
  validateRefreshToken,
  signAccessToken,
  userFromPayload,
  getDefaultPermissions,
} from '@/lib/miu-jwt';
import { decodeSession, SESSION_COOKIE as DEMO_SESSION_COOKIE } from '@/lib/session';
import type { MiuSession } from '@/types/auth';

// Diagnóstico: ponlo en false para silenciar los logs.
const DEBUG = process.env.NODE_ENV !== 'production';
const log = (...args: unknown[]) => {
  if (DEBUG) console.log('[proxy]', ...args);
};

// ==========================================
// Rutas Públicas (no requieren autenticación)
// ==========================================

const PUBLIC_PATHS = [
  '/login',
  '/offline',
  '/api/auth/login',
  '/api/auth/callback',
  '/api/auth/logout',
  '/api/auth/refresh',
  '/api/auth/jwks',
  '/api/health',
  '/manifest.webmanifest',
  '/icons/',
  '/sw.js',
];

const PUBLIC_PREFIXES = ['/_next/', '/icons/', '/images/', '/fonts/'];

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return true;
  }
  return PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));
}

// ==========================================
// Sesión unificada
// ==========================================

interface SesionUnificada {
  user: {
    id: string;
    email: string;
    name: string;
    picture?: string;
    roles: string[];
    permissions: string[];
    hd: string;
    lastLoginAt: string;
  };
  accessToken: string;
  refreshToken?: string;
  accessExpiresAt: number;
  refreshExpiresAt: number;
  sessionId: string;
  isDemo: boolean;
  /** Presente solo en sesiones de producción, para poder renovarlas. */
  produccion?: MiuSession;
}

function desdeProduccion(session: MiuSession): SesionUnificada {
  return {
    user: {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      picture: session.user.picture,
      roles: session.user.roles,
      permissions: session.user.permissions,
      hd: session.user.hd,
      lastLoginAt: session.user.lastLoginAt,
    },
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
    accessExpiresAt: session.accessExpiresAt,
    refreshExpiresAt: session.refreshExpiresAt,
    sessionId: session.sessionId,
    isDemo: false,
    produccion: session,
  };
}

async function getUnifiedSession(cookieHeader: string | null): Promise<SesionUnificada | null> {
  if (!cookieHeader) {
    log('sin header Cookie');
    return null;
  }

  const cookies = parseCookieHeader(cookieHeader);
  log('cookies recibidas:', Object.keys(cookies));

  // 1. Sesión de producción (cifrada, posiblemente troceada)
  const session = await getSessionFromCookie(cookieHeader);
  if (session) {
    log('sesión de producción descifrada para', session.user.email);
    return desdeProduccion(session);
  }

  // 2. Sesión demo (legacy base64)
  const demoSessionCookie = cookies[DEMO_SESSION_COOKIE];
  if (demoSessionCookie) {
    const demoUser = decodeSession(demoSessionCookie);
    if (demoUser) {
      const roles =
        demoUser.role === 'Estudiante' ? ['estudiante'] : [demoUser.role.toLowerCase()];
      return {
        user: {
          id: `demo-${demoUser.email}`,
          email: demoUser.email,
          name: demoUser.name,
          roles,
          permissions: getDefaultPermissions(roles as never),
          hd: 'uniautonoma.edu.co',
          lastLoginAt: new Date().toISOString(),
        },
        accessToken: `demo-${demoUser.email}`,
        accessExpiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
        refreshExpiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
        sessionId: `demo-${demoUser.email}`,
        isDemo: true,
      };
    }
  }

  return null;
}

// ==========================================
// Renovación de sesión
// ==========================================

/**
 * Renueva el access token en el propio proxy.
 *
 * Antes se hacía un `fetch('/api/auth/refresh')` interno, pero la cookie nueva
 * que devolvía esa respuesta se descartaba: el navegador nunca la recibía y el
 * proxy volvía a fallar en el siguiente request (bucle de redirecciones).
 * Renovando aquí, la cookie se escribe directamente en la respuesta al cliente.
 */
async function renovarSesion(
  sesion: SesionUnificada
): Promise<{ sesion: SesionUnificada; cookies: { name: string; value: string }[] } | null> {
  if (sesion.isDemo || !sesion.produccion?.refreshToken) return null;

  try {
    const payload = await validateRefreshToken(sesion.produccion.refreshToken);

    if (payload.sid !== sesion.sessionId) {
      console.warn('[proxy] El refresh token pertenece a otra sesión');
      return null;
    }

    const nuevoAccessToken = await signAccessToken(
      userFromPayload(payload, sesion.user.lastLoginAt),
      sesion.sessionId
    );

    const actualizada: MiuSession = {
      ...sesion.produccion,
      accessToken: nuevoAccessToken,
      accessExpiresAt: payload.exp * 1000,
    };

    const valorCifrado = await encryptSession(actualizada);

    return {
      sesion: desdeProduccion(actualizada),
      cookies: construirCookiesSesion(valorCifrado),
    };
  } catch (error) {
    console.warn('[proxy] No se pudo renovar la sesión:', (error as Error).message);
    return null;
  }
}

// ==========================================
// Respuesta con identidad
// ==========================================

interface OpcionesRespuesta {
  request: NextRequest;
  sesion: SesionUnificada;
  isHttps: boolean;
  cookies?: { name: string; value: string }[];
  headersExtra?: Record<string, string>;
}

/**
 * Construye la respuesta `next()` conservando las cabeceras originales de la
 * petición y añadiendo la identidad del usuario, de modo que los Server
 * Components puedan leerla con `headers()`.
 */
function responderConIdentidad({
  request,
  sesion,
  isHttps,
  cookies,
  headersExtra,
}: OpcionesRespuesta): NextResponse {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-user-id', sesion.user.id);
  requestHeaders.set('x-user-email', sesion.user.email);
  requestHeaders.set('x-user-name', sesion.user.name);
  requestHeaders.set('x-user-roles', sesion.user.roles.join(','));
  requestHeaders.set('x-user-permissions', sesion.user.permissions.join(','));
  requestHeaders.set('x-session-id', sesion.sessionId);
  requestHeaders.set('x-user-hd', sesion.user.hd);
  requestHeaders.set('x-is-demo', sesion.isDemo ? 'true' : 'false');

  const response = NextResponse.next({ request: { headers: requestHeaders } });

  if (cookies && cookies.length > 0) {
    const opciones = getCookieOptions(isHttps);
    for (const cookie of cookies) {
      response.cookies.set({
        name: cookie.name,
        value: cookie.value,
        httpOnly: opciones.httpOnly,
        secure: opciones.secure,
        sameSite: opciones.sameSite,
        path: opciones.path,
        maxAge: opciones.maxAge,
      });
    }
  }

  response.headers.set('x-miu-authenticated', 'true');

  for (const [nombre, valor] of Object.entries(headersExtra ?? {})) {
    response.headers.set(nombre, valor);
  }

  return response;
}

// ==========================================
// Proxy Principal
// ==========================================

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Rutas públicas -> pasar
  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  log('request a', pathname);

  // 2. Obtener sesión (producción O demo)
  const cookieHeader = request.headers.get('cookie');
  const sesion = await getUnifiedSession(cookieHeader);

  if (!sesion) {
    log('REDIRECT a /login: no hay sesión válida');
    return redirectToLogin(request);
  }

  const isHttps = request.nextUrl.protocol === 'https:';

  // 3. Sesión demo: solo comprobar expiración
  if (sesion.isDemo) {
    if (sesion.accessExpiresAt < Date.now()) {
      log('REDIRECT a /login: sesión demo expirada');
      return redirectToLogin(request);
    }

    return responderConIdentidad({ request, sesion, isHttps });
  }

  // 4. Sesión de producción: validar firma, exp y claims
  try {
    await validateAccessToken(sesion.accessToken);
  } catch (error) {
    log('access token inválido:', (error as Error).message);

    const renovada = await renovarSesion(sesion);
    if (renovada) {
      log('sesión renovada correctamente');
      return responderConIdentidad({
        request,
        sesion: renovada.sesion,
        isHttps,
        cookies: renovada.cookies,
        headersExtra: { 'x-miu-refreshed': 'true' },
      });
    }

    log('REDIRECT a /login: token inválido y refresh falló');
    return redirectToLogin(request);
  }

  // 5. Refresh proactivo si al access token le queda poco de vida
  const segundosRestantes =
    Math.floor(sesion.accessExpiresAt / 1000) - Math.floor(Date.now() / 1000);

  if (segundosRestantes < 300) {
    const renovada = await renovarSesion(sesion);
    if (renovada) {
      log('refresh proactivo aplicado; expiraba en', segundosRestantes, 's');
      return responderConIdentidad({
        request,
        sesion: renovada.sesion,
        isHttps,
        cookies: renovada.cookies,
        headersExtra: { 'x-miu-refreshed': 'true' },
      });
    }
  }

  // 6. Sesión válida -> inyectar headers para el resto de la app
  log('sesión válida para', sesion.user.email);
  return responderConIdentidad({ request, sesion, isHttps });
}

// ==========================================
// Helpers
// ==========================================

function redirectToLogin(request: NextRequest): NextResponse {
  const loginUrl = new URL('/login', request.url);
  loginUrl.searchParams.set('redirect', request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(loginUrl);
}

// ==========================================
// Configuración del Matcher
// ==========================================

export const config = {
  matcher: [
    /*
     * Todo excepto:
     * - api (cada ruta valida su propia sesión)
     * - _next/static, _next/image (assets)
     * - icons, images, sw.js, manifest, favicon, robots, sitemap
     */
    '/((?!api|_next/static|_next/image|icons|images|sw\\.js|manifest\\.webmanifest|favicon\\.ico|icon\\.png|robots\\.txt|sitemap\\.xml).*)',
  ],
};
