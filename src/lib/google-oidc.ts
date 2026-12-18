/**
 * Cliente OIDC para Google Workspace
 * Maneja el flujo Authorization Code + PKCE contra Google
 */

import {
  createRemoteJWKSet,
  jwtVerify,
  JWTPayload,
  calculateJwkThumbprint,
} from 'jose';
import type { GoogleIdTokenClaims } from '@/types/auth';

// ==========================================
// PKCE Utilities (RFC 7636) - Implementación nativa
// ==========================================

function base64URLEncode(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

function generateRandomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

export function generateCodeVerifier(): string {
  // RFC 7636: 43-128 chars, unreserved
  return base64URLEncode(generateRandomBytes(32));
}

export async function generateCodeChallenge(codeVerifier: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(codeVerifier);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return base64URLEncode(new Uint8Array(hash));
}

export function generateRandomString(length: number): string {
  return base64URLEncode(generateRandomBytes(length));
}

// ==========================================
// Configuración
// ==========================================

export interface GoogleOIDCConfig {
  clientId: string;
  clientSecret: string;
  issuer: string;
  jwksUri: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  userinfoEndpoint: string;
  revocationEndpoint: string;
  redirectUri: string;
  scopes: string[];
  allowedHd: string;
}

function getConfig(): GoogleOIDCConfig {
  return {
    clientId: process.env.GOOGLE_CLIENT_ID!,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    issuer: process.env.GOOGLE_ISSUER || 'https://accounts.google.com',
    jwksUri: process.env.GOOGLE_JWKS_URI || 'https://www.googleapis.com/oauth2/v3/certs',
    authorizationEndpoint:
      process.env.GOOGLE_AUTHORIZATION_ENDPOINT || 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: process.env.GOOGLE_TOKEN_ENDPOINT || 'https://oauth2.googleapis.com/token',
    userinfoEndpoint: process.env.GOOGLE_USERINFO_ENDPOINT || 'https://www.googleapis.com/oauth2/v3/userinfo',
    revocationEndpoint: process.env.GOOGLE_REVOCATION_ENDPOINT || 'https://oauth2.googleapis.com/revoke',
    redirectUri: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback/google`,
    scopes: ['openid', 'email', 'profile'],
    allowedHd: process.env.GOOGLE_ALLOWED_HD || 'uniautonoma.edu.co',
  };
}

// ==========================================
// JWKS Cache para validación de tokens Google
// ==========================================

const googleJWKS = createRemoteJWKSet(new URL(getConfig().jwksUri));

// ==========================================
// PKCE Interface
// ==========================================

export interface PKCEPair {
  codeVerifier: string;
  codeChallenge: string;
  codeChallengeMethod: 'S256';
}

export async function generatePKCE(): Promise<PKCEPair> {
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = await generateCodeChallenge(codeVerifier);
  return {
    codeVerifier,
    codeChallenge,
    codeChallengeMethod: 'S256',
  };
}

export function generateState(): string {
  return generateRandomString(32);
}

export function generateNonce(): string {
  return generateRandomString(32);
}

// ==========================================
// URLs de Autorización
// ==========================================

export interface AuthUrlParams {
  state: string;
  nonce: string;
  codeChallenge: string;
  loginHint?: string;
  hd?: string;
  prompt?: 'none' | 'consent' | 'select_account';
}

export function buildAuthorizationUrl(params: AuthUrlParams): URL {
  const config = getConfig();
  const url = new URL(config.authorizationEndpoint);

  url.searchParams.set('client_id', config.clientId);
  url.searchParams.set('redirect_uri', config.redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', config.scopes.join(' '));
  url.searchParams.set('state', params.state);
  url.searchParams.set('nonce', params.nonce);
  url.searchParams.set('code_challenge', params.codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('access_type', 'offline');
  url.searchParams.set('prompt', params.prompt || 'consent');

  if (params.loginHint) {
    url.searchParams.set('login_hint', params.loginHint);
  }
  if (params.hd) {
    url.searchParams.set('hd', params.hd);
  }

  return url;
}

// ==========================================
// Intercambio de Código por Tokens
// ==========================================

export interface GoogleTokenResponse {
  access_token: string;
  refresh_token?: string;
  id_token: string;
  expires_in: number;
  token_type: 'Bearer';
  scope: string;
}

export async function exchangeCodeForTokens(
  code: string,
  codeVerifier: string
): Promise<GoogleTokenResponse> {
  const config = getConfig();

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: config.redirectUri,
    code_verifier: codeVerifier,
    client_id: config.clientId,
    client_secret: config.clientSecret,
  });

  const response = await fetch(config.tokenEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body,
    cache: 'no-store',
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(
      `Token exchange failed: ${error.error_description || error.error || response.statusText}`
    );
  }

  return response.json();
}

export async function refreshAccessToken(refreshToken: string): Promise<GoogleTokenResponse> {
  const config = getConfig();

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: config.clientId,
    client_secret: config.clientSecret,
  });

  const response = await fetch(config.tokenEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body,
    cache: 'no-store',
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(
      `Token refresh failed: ${error.error_description || error.error || response.statusText}`
    );
  }

  return response.json();
}

export async function revokeToken(token: string, tokenTypeHint: 'access_token' | 'refresh_token' = 'access_token'): Promise<void> {
  const config = getConfig();

  const body = new URLSearchParams({
    token,
    token_type_hint: tokenTypeHint,
    client_id: config.clientId,
    client_secret: config.clientSecret,
  });

  const response = await fetch(config.revocationEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body,
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Token revocation failed: ${response.statusText}`);
  }
}

// ==========================================
// Validación de ID Token (Google)
// ==========================================

export async function validateGoogleIdToken(
  idToken: string,
  expectedNonce: string
): Promise<GoogleIdTokenClaims> {
  const config = getConfig();

  const { payload } = await jwtVerify(idToken, googleJWKS, {
    issuer: config.issuer,
    audience: config.clientId,
    clockTolerance: 30,
  });

  const claims = payload as GoogleIdTokenClaims;

  if (claims.nonce !== expectedNonce) {
    throw new Error('Nonce mismatch: posible replay attack');
  }

  if (!claims.email_verified) {
    throw new Error('Email no verificado por Google');
  }

  if (!claims.hd || claims.hd !== config.allowedHd) {
    throw new Error(`Dominio no autorizado: ${claims.hd || 'sin hd'}. Requerido: ${config.allowedHd}`);
  }

  return claims;
}

// ==========================================
// UserInfo Endpoint
// ==========================================

export interface GoogleUserInfo extends GoogleIdTokenClaims {}

export async function getGoogleUserInfo(accessToken: string): Promise<GoogleUserInfo> {
  const config = getConfig();

  const response = await fetch(config.userinfoEndpoint, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`UserInfo request failed: ${response.statusText}`);
  }

  return response.json();
}

// ==========================================
// Utilidades de Claves
// ==========================================

export async function getGoogleJwkThumbprint(): Promise<string> {
  const response = await fetch(getConfig().jwksUri);
  const jwks = await response.json();
  const sigKey = jwks.keys[0];
  return calculateJwkThumbprint(sigKey);
}