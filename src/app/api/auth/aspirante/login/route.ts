/**
 * Inicio de sesión con credenciales asignadas por la Universidad
 * (correo + contraseña). El aspirante NO crea su cuenta aquí: la Universidad
 * asigna las credenciales y él completa su inscripción en /admision.
 *
 * POST /api/auth/aspirante/login
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  getRequestOrigin,
  isSameOriginRequest,
  safeRedirectPath,
} from '@/lib/http';
import { checkRateLimit, getClientIp, resetRateLimit } from '@/lib/rate-limit';
import { verifyPassword } from '@/lib/auth/password';
import {
  aMiuUser,
  obtenerUsuarioPorCorreo,
  registrarAcceso,
} from '@/lib/auth/users';
import { signTokenPair } from '@/lib/miu-jwt';
import {
  construirCookiesSesion,
  encryptSession,
  getCookieOptions,
} from '@/lib/token-vault';
import { auditLog, AuditEvents } from '@/lib/audit';
import { LEGACY_DEMO_COOKIE } from '@/lib/constants';
import { rutaInicioPorRoles } from '@/lib/auth';

const LOGIN_LIMIT = 8;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;

function loginError(origin: string, code: string): NextResponse {
  const url = new URL('/login', origin);
  url.searchParams.set('error', code);
  url.searchParams.set('modo', 'aspirante');
  url.hash = 'aspirante';
  return NextResponse.redirect(url, 303);
}

export async function POST(request: NextRequest) {
  const origin = getRequestOrigin(request);
  const isHttps = origin.startsWith('https://');

  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Origen no permitido' }, { status: 403 });
  }

  let correo = '';
  let password = '';
  let redirectTo = '/';
  try {
    const formData = await request.formData();
    correo = String(formData.get('email') ?? '').trim().toLowerCase();
    password = String(formData.get('password') ?? '');
    redirectTo = safeRedirectPath(String(formData.get('redirect') ?? '/'));
  } catch {
    return loginError(origin, 'aspirante_invalido');
  }

  const ip = getClientIp(request.headers);

  // Límite por IP (evita probar muchas cuentas desde la misma conexión).
  const ipLimit = checkRateLimit(`aspirante-login-ip:${ip}`, 40, LOGIN_WINDOW_MS);
  if (!ipLimit.allowed) {
    return loginError(origin, 'rate');
  }

  const rateKey = `aspirante-login:${ip}:${correo}`;
  const limit = checkRateLimit(rateKey, LOGIN_LIMIT, LOGIN_WINDOW_MS);
  if (!limit.allowed) {
    await auditLog({
      eventType: AuditEvents.SECURITY_RATE_LIMIT,
      userId: 'unknown',
      userEmail: correo || 'unknown',
      ip,
      userAgent: request.headers.get('user-agent') || 'unknown',
      success: false,
      errorCode: 'rate_limit',
      metadata: { scope: 'aspirante-login' },
    });
    return loginError(origin, 'rate');
  }

  // Validación de formato en servidor (sin consultar la BD si es inválido).
  const formatoValido =
    /^[^\s@]+@[^\s@]+$/.test(correo) &&
    correo.length <= 254 &&
    password.length > 0 &&
    password.length <= 200;
  if (!formatoValido) {
    return loginError(origin, 'aspirante_invalido');
  }

  const user = await obtenerUsuarioPorCorreo(correo);
  const passwordOk = await verifyPassword(password, user?.passwordHash ?? null);
  // Nota: verifyPassword usa timingSafeEqual; el query es parametrizado (Drizzle).
  const puedeIngresar = Boolean(user && passwordOk && user.estado === 'activo');

  if (!user || !puedeIngresar) {
    await auditLog({
      eventType: AuditEvents.USER_LOGIN_FAILED,
      userId: user?.id ?? 'unknown',
      userEmail: correo || 'unknown',
      ip,
      userAgent: request.headers.get('user-agent') || 'unknown',
      success: false,
      errorCode: 'credenciales_invalidas',
      metadata: { provider: 'credenciales' },
    });
    return loginError(origin, 'aspirante_invalido');
  }

  resetRateLimit(rateKey);
  await registrarAcceso(user.id);

  const miuUser = aMiuUser(user);
  const tokenPair = await signTokenPair(miuUser);
  const session = {
    user: miuUser,
    accessToken: tokenPair.accessToken,
    refreshToken: tokenPair.refreshToken,
    accessExpiresAt: tokenPair.accessExpiresAt,
    refreshExpiresAt: tokenPair.refreshExpiresAt,
    sessionId: tokenPair.sessionId,
  };

  const encryptedSession = await encryptSession(session);
  const cookiesSesion = construirCookiesSesion(encryptedSession);
  const destino = redirectTo === '/' ? rutaInicioPorRoles(user.roles) : redirectTo;
  const response = NextResponse.redirect(new URL(destino, origin), 303);
  const cookieOpts = getCookieOptions(isHttps);

  for (const cookie of cookiesSesion) {
    response.cookies.set({
      name: cookie.name,
      value: cookie.value,
      httpOnly: cookieOpts.httpOnly,
      secure: cookieOpts.secure,
      sameSite: cookieOpts.sameSite,
      path: cookieOpts.path,
      maxAge: cookieOpts.maxAge,
    });
  }

  response.cookies.delete(LEGACY_DEMO_COOKIE);

  await auditLog({
    eventType: AuditEvents.USER_LOGIN,
    userId: user.id,
    userEmail: user.correo,
    ip,
    userAgent: request.headers.get('user-agent') || 'unknown',
    success: true,
    metadata: {
      provider: 'credenciales',
      roles: user.roles,
      sessionId: session.sessionId,
    },
  });

  return response;
}
