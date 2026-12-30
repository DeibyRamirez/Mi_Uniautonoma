/**
 * Inicio de sesión institucional - Inicia flujo OIDC Authorization Code + PKCE contra Google
 * GET /api/auth/login -> Redirect a Google
 *
 * El acceso demo por correo (POST) fue eliminado. Los aspirantes usan
 * POST /api/auth/aspirante/login con las credenciales asignadas por la Universidad.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getRequestOrigin, safeRedirectPath } from '@/lib/http';
import {
  generatePKCE,
  generateState,
  generateNonce,
  buildAuthorizationUrl,
} from '@/lib/google-oidc';
import { PKCEStore } from '@/lib/pkce-store';
import { getSessionFromCookie } from '@/lib/token-vault';

export async function GET(request: NextRequest) {
  const origin = getRequestOrigin(request);
  const isHttps = origin.startsWith('https://');

  // Verificar si ya hay sesión válida
  const cookieHeader = request.headers.get('cookie');
  if (cookieHeader) {
    const session = await getSessionFromCookie(cookieHeader);
    if (session) {
      return NextResponse.redirect(new URL('/', origin), 302);
    }
  }

  // Generar PKCE
  const { codeVerifier, codeChallenge } = await generatePKCE();
  const state = generateState();
  const nonce = generateNonce();

  // Guardar PKCE en store (server-side, TTL 10 min)
  await PKCEStore.save(state, {
    codeVerifier,
    codeChallenge,
    nonce,
    createdAt: Date.now(),
    redirectUrl: safeRedirectPath(new URL(request.url).searchParams.get('redirect')),
  });

  // Construir URL de autorización Google
  const authUrl = buildAuthorizationUrl({
    state,
    nonce,
    codeChallenge,
    hd: 'uniautonoma.edu.co',
    prompt: 'select_account',
  });

  // Redirect a Google
  const response = NextResponse.redirect(authUrl.toString(), 302);

  // Cookie opcional para tracking (no sensible)
  response.cookies.set('miu_oauth_state', state, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 10, // 10 min
  });

  return response;
}
