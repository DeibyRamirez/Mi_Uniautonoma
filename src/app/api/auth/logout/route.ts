/**
 * Logout - Revoca tokens y limpia sesión
 * POST /api/auth/logout
 * Opcional: ?revoke_google=true para revocar también en Google
 * Opcional: ?redirect=/custom-path
 */

import { NextRequest, NextResponse } from 'next/server';
import { getRequestOrigin } from '@/lib/http';
import { revokeToken } from '@/lib/google-oidc';
import { getSessionFromCookie, limpiarCookiesSesion } from '@/lib/token-vault';
import { validateRefreshToken } from '@/lib/miu-jwt';
import { auditLog, AuditEvents } from '@/lib/audit';
import { SESSION_COOKIE as DEMO_SESSION_COOKIE } from '@/lib/constants';

export async function POST(request: NextRequest) {
  const origin = getRequestOrigin(request);
  const searchParams = request.nextUrl.searchParams;
  const revokeGoogle = searchParams.get('revoke_google') === 'true';
  const redirectPath = searchParams.get('redirect') || '/login';

  // Obtener sesión actual para audit y revocación
  const cookieHeader = request.headers.get('cookie');
  const session = await getSessionFromCookie(cookieHeader);

  let userId = 'unknown';
  let userEmail = 'unknown';

  if (session) {
    userId = session.user.id;
    userEmail = session.user.email;

    // Revocar refresh token en Google (opcional)
    if (revokeGoogle) {
      try {
        await revokeToken(session.refreshToken, 'refresh_token');
      } catch (error) {
        console.warn('[Logout] Error revocando token en Google:', error);
        // No bloquear logout por esto
      }
    }
  }

  // Crear respuesta de redirect
  const response = NextResponse.redirect(new URL(redirectPath, origin), 302);

  const isHttps = origin.startsWith('https://');
  const cookieOptions = {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 0,
  };

  // Limpiar TODAS las cookies de sesión (producción, troceadas y demo)
  limpiarCookiesSesion(response, isHttps);
  response.cookies.set(DEMO_SESSION_COOKIE, '', cookieOptions);
  response.cookies.delete('miu_oauth_state');

  // Audit log
  await auditLog({
    eventType: AuditEvents.USER_LOGOUT,
    userId,
    userEmail,
    ip: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown',
    userAgent: request.headers.get('user-agent') || 'unknown',
    success: true,
    metadata: {
      revokeGoogle,
      sessionId: session?.sessionId,
    },
  });

  return response;
}

// GET para compatibilidad (link directo)
export async function GET(request: NextRequest) {
  return POST(request);
}