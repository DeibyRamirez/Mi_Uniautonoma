/**
 * Callback OIDC - Recibe código de autorización de Google
 * Intercambia code por tokens, valida ID token, crea sesión propia
 * GET /api/auth/callback/google?code=...&state=...
 */

import { NextRequest, NextResponse } from 'next/server';
import { getRequestOrigin } from '@/lib/http';
import {
  exchangeCodeForTokens,
  validateGoogleIdToken,
  getGoogleUserInfo,
} from '@/lib/google-oidc';
import { PKCEStore } from '@/lib/pkce-store';
import { signTokenPair, getDefaultPermissions } from '@/lib/miu-jwt';
import { encryptSession, construirCookiesSesion, getCookieOptions } from '@/lib/token-vault';
import { auditLog, AuditEvents } from '@/lib/audit';
import type { MiuUser, MiuRole } from '@/types/auth';

// ==========================================
// Mapeo de roles (extensible para futuro)
// ==========================================

function resolveRoles(email: string): MiuRole[] {
  const roles: MiuRole[] = ['estudiante'];
  return roles;
}

// ==========================================
// Handler Principal
// ==========================================

export async function GET(request: NextRequest) {
  const origin = getRequestOrigin(request);
  const isHttps = origin.startsWith('https://');
  const searchParams = request.nextUrl.searchParams;

  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');
  const errorDescription = searchParams.get('error_description');

  // 1. Manejar errores de Google
  if (error) {
    await auditLog({
      eventType: AuditEvents.USER_LOGIN_FAILED,
      userId: 'unknown',
      userEmail: 'unknown',
      ip: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
      success: false,
      errorCode: error,
      metadata: { errorDescription, provider: 'google' },
    });

    const errorUrl = new URL('/login', origin);
    errorUrl.searchParams.set('error', 'oauth_failed');
    errorUrl.searchParams.set('details', error);
    return NextResponse.redirect(errorUrl, 302);
  }

  // 2. Validar parámetros requeridos
  if (!code || !state) {
    return NextResponse.redirect(new URL('/login?error=invalid_callback', origin), 302);
  }

  // 3. Recuperar y consumir PKCE data
  const pkceData = await PKCEStore.consume(state);
  if (!pkceData) {
    await auditLog({
      eventType: AuditEvents.SECURITY_SUSPICIOUS,
      userId: 'unknown',
      userEmail: 'unknown',
      ip: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
      success: false,
      errorCode: 'invalid_pkce_state',
      metadata: { state, provider: 'google' },
    });
    return NextResponse.redirect(new URL('/login?error=invalid_state', origin), 302);
  }

  try {
    // 4. Intercambiar code por tokens de Google
    const googleTokens = await exchangeCodeForTokens(code, pkceData.codeVerifier);

    // 5. Validar ID Token
    const claims = await validateGoogleIdToken(googleTokens.id_token, pkceData.nonce);

    // 6. Roles
    const roles = resolveRoles(claims.email);

    // 7. Construir usuario Mi Uniautónoma
    const miuUser: MiuUser = {
      id: claims.sub,
      email: claims.email,
      name: claims.name,
      picture: claims.picture,
      hd: claims.hd as 'uniautonoma.edu.co',
      roles,
      permissions: getDefaultPermissions(roles),
      lastLoginAt: new Date().toISOString(),
    };

    // 8. Firmar TU JWT (access + refresh)
    const tokenPair = await signTokenPair(miuUser);

    // 9. Crear sesión completa
    const session = {
      user: miuUser,
      accessToken: tokenPair.accessToken,
      refreshToken: tokenPair.refreshToken,
      accessExpiresAt: tokenPair.accessExpiresAt,
      refreshExpiresAt: tokenPair.refreshExpiresAt,
      sessionId: tokenPair.sessionId,
    };

    // 10. Encriptar sesión para cookie
    const encryptedSession = await encryptSession(session);
    const cookiesSesion = construirCookiesSesion(encryptedSession);

    console.log(
      '[Auth Callback] miu_session: %d bytes (%d cookie/s)',
      encryptedSession.length,
      cookiesSesion.length
    );

    // 11. Redirect a página original (o home)
    const redirectUrl = pkceData.redirectUrl || '/';
    const response = NextResponse.redirect(new URL(redirectUrl, origin), 302);

    // 12. Set cookie HttpOnly segura (una o varias si no cabe en 4096 bytes)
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

    // Limpiar cookie de state temporal
    response.cookies.delete('miu_oauth_state');

    // 13. Audit log exitoso
    await auditLog({
      eventType: AuditEvents.USER_LOGIN,
      userId: miuUser.id,
      userEmail: miuUser.email,
      ip: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
      success: true,
      metadata: {
        provider: 'google',
        roles: miuUser.roles,
        sessionId: session.sessionId,
      },
    });

    return response;
  } catch (error) {
    console.error('[Auth Callback] Error:', error);

    await auditLog({
      eventType: AuditEvents.USER_LOGIN_FAILED,
      userId: 'unknown',
      userEmail: 'unknown',
      ip: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
      success: false,
      errorCode: error instanceof Error ? error.message : 'unknown_error',
      metadata: { provider: 'google' },
    });

    return NextResponse.redirect(new URL('/login?error=token_exchange', origin), 302);
  }
}