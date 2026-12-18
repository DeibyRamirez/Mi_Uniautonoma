/**
 * Refresh Token - Renueva access token usando refresh token
 * POST /api/auth/refresh
 * Body: {} (lee refresh token de cookie HttpOnly)
 * Retorna: nuevo access token + nueva cookie de sesión encriptada
 */

import { NextRequest, NextResponse } from 'next/server';
import { getRequestOrigin } from '@/lib/http';
import {
  getSessionFromCookie,
  encryptSession,
  construirCookiesSesion,
  getCookieOptions,
  limpiarCookiesSesion,
} from '@/lib/token-vault';
import { validateRefreshToken, signAccessToken, userFromPayload } from '@/lib/miu-jwt';
import { auditLog, AuditEvents } from '@/lib/audit';

export async function POST(request: NextRequest) {
  const origin = getRequestOrigin(request);
  const isHttps = origin.startsWith('https://');

  // 1. Obtener sesión desde cookie
  const cookieHeader = request.headers.get('cookie');
  const session = await getSessionFromCookie(cookieHeader);

  if (!session) {
    return NextResponse.json(
      { error: 'No session', code: 'NO_SESSION' },
      { status: 401 }
    );
  }

  // 2. Validar refresh token (firma, exp, tipo)
  let payload;
  try {
    payload = await validateRefreshToken(session.refreshToken);
  } catch (error) {
    // Refresh token inválido/expirado -> logout forzado
    const response = NextResponse.json(
      { error: 'Refresh token invalid', code: 'INVALID_REFRESH_TOKEN' },
      { status: 401 }
    );
    limpiarCookiesSesion(response, isHttps);
    return response;
  }

  // 3. Verificar que el refresh token pertenece a la misma sesión
  if (payload.sid !== session.sessionId) {
    await auditLog({
      eventType: AuditEvents.SECURITY_SUSPICIOUS,
      userId: payload.sub,
      userEmail: payload.email,
      ip: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
      success: false,
      errorCode: 'session_mismatch',
      metadata: { expectedSid: session.sessionId, receivedSid: payload.sid },
    });

    const response = NextResponse.json(
      { error: 'Session mismatch', code: 'SESSION_MISMATCH' },
      { status: 401 }
    );
    limpiarCookiesSesion(response, isHttps);
    return response;
  }

  // 4. Generar nuevo access token (mismo sessionId, nuevo jti)
  const newAccessToken = await signAccessToken(
    userFromPayload(payload, session.user.lastLoginAt),
    session.sessionId
  );

  const newAccessExpiresAt = Date.now() + 3600 * 1000; // 1 hora

  // 5. Actualizar sesión con nuevo access token
  const updatedSession = {
    ...session,
    accessToken: newAccessToken,
    accessExpiresAt: newAccessExpiresAt,
  };

  // 6. Encriptar y setear cookie actualizada
  const encryptedSession = await encryptSession(updatedSession);
  const cookiesSesion = construirCookiesSesion(encryptedSession);

  const response = NextResponse.json({
    success: true,
    accessExpiresAt: newAccessExpiresAt,
  });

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

  // 7. Audit log
  await auditLog({
    eventType: AuditEvents.USER_LOGIN, // Reutilizar evento de login/refresh
    userId: payload.sub,
    userEmail: payload.email,
    ip: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown',
    userAgent: request.headers.get('user-agent') || 'unknown',
    success: true,
    metadata: {
      type: 'token_refresh',
      sessionId: session.sessionId,
    },
  });

  return response;
}