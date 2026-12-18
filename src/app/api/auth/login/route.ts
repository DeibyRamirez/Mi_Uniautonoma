/**
 * Inicio de sesión - Inicia flujo OIDC Authorization Code + PKCE contra Google
 * GET /api/auth/login -> Redirect a Google
 * POST /api/auth/login -> Inicio directo con email (legacy/demo, se mantiene por compatibilidad)
 */

import { NextRequest, NextResponse } from 'next/server';
import { getRequestOrigin } from '@/lib/http';
import {
  generatePKCE,
  generateState,
  generateNonce,
  buildAuthorizationUrl,
} from '@/lib/google-oidc';
import { PKCEStore } from '@/lib/pkce-store';

// ==========================================
// GET - Iniciar flujo OIDC (nuevo flujo Google)
// ==========================================

export async function GET(request: NextRequest) {
  const origin = getRequestOrigin(request);
  const isHttps = origin.startsWith('https://');

  // Verificar si ya hay sesión válida
  const cookieHeader = request.headers.get('cookie');
  if (cookieHeader) {
    const { getSessionFromCookie } = await import('@/lib/token-vault');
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
    redirectUrl: new URL(request.url).searchParams.get('redirect') || '/',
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

// ==========================================
// POST - Legacy demo login (mantener compatibilidad)
// ==========================================

import { SESSION_COOKIE } from '@/lib/constants';
import { createDemoUser, encodeSession, isInstitutionalEmail } from '@/lib/session';

export async function POST(request: NextRequest) {
  const origin = getRequestOrigin(request);
  const isHttps = origin.startsWith('https://');

  let email = '';
  try {
    const formData = await request.formData();
    email = String(formData.get('email') ?? '').trim().toLowerCase();
  } catch {
    return NextResponse.redirect(new URL('/login?error=email', origin), 303);
  }

  if (!isInstitutionalEmail(email)) {
    return NextResponse.redirect(new URL('/login?error=email', origin), 303);
  }

  const user = createDemoUser(email);
  const response = NextResponse.redirect(new URL('/', origin), 303);
  response.cookies.set({
    name: SESSION_COOKIE,
    value: encodeSession(user),
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}