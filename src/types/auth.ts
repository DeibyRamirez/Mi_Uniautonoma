/**
 * Tipos centrales de autenticación y autorización
 * Único source of truth para tipos de auth en toda la app
 */

import type { JWTPayload } from 'jose';

// ==========================================
// GOOGLE / OIDC Claims
// ==========================================

export interface GoogleIdTokenClaims extends JWTPayload {
  /** Identificador único del usuario en Google (sub) */
  sub: string;
  /** Email del usuario */
  email: string;
  /** Email verificado */
  email_verified: boolean;
  /** Nombre completo */
  name: string;
  /** Nombre dado */
  given_name?: string;
  /** Apellido */
  family_name?: string;
  /** Foto de perfil */
  picture?: string;
  /** Hosted domain (ej: uniautonoma.edu.co) */
  hd?: string;
  /** Locale */
  locale?: string;
  /** Emisor del token */
  iss: string;
  /** Audiencia (client_id) */
  aud: string | string[];
  /** Expiración (epoch seconds) */
  exp: number;
  /** Emitido en (epoch seconds) */
  iat: number;
  /** Autenticación con MFA/2FA */
  amr?: string[];
}

// ==========================================
// TU JWT PROPIO (Mi Uniautónoma)
// ==========================================

export interface MiuJWTPayload extends JWTPayload {
  /** Emisor: tu app */
  iss: 'mi-uniautonoma-pwa';
  /** Subject: user ID interno (igual a Google sub) */
  sub: string;
  /** Audiencia: tu app */
  aud: 'mi-uniautonoma-pwa';
  /** Email institucional */
  email: string;
  /** Nombre completo */
  name: string;
  /** Foto de perfil */
  picture?: string;
  /** Hosted domain verificado (null para cuentas con credenciales asignadas) */
  hd: string | null;
  /** Roles/permisos en TU sistema */
  roles: MiuRole[];
  /** Permisos granulares calculados */
  permissions: MiuPermission[];
  /** ID de sesión para revocación */
  sid: string;
  /** Tipo de token */
  typ: 'access' | 'refresh';
  /** Expiración (epoch seconds) */
  exp: number;
  /** Emitido en (epoch seconds) */
  iat: number;
  /** JWT ID único */
  jti: string;
}

export type MiuRole =
  | 'aspirante'
  | 'estudiante'
  | 'docente'
  | 'administrativo'
  | 'admisiones'
  | 'admin'
  | 'superadmin';

export type MiuPermission =
  | 'profile:read'
  | 'profile:write'
  | 'carnet:read'
  | 'horario:read'
  | 'noticias:read'
  | 'servicios:read'
  | 'servicios:launch'
  | 'mapa:read'
  | 'evaluacion:read'
  | 'bienestar:read'
  | 'tramites:read'
  | 'tramites:write'
  | 'inscripcion:read'
  | 'inscripcion:write'
  | 'onboarding:read'
  | 'admin:users:read'
  | 'admin:users:write'
  | 'admin:roles:read'
  | 'admin:roles:write'
  | 'audit:read';

// ==========================================
// Sesión de Usuario (Estado en App)
// ==========================================

export interface MiuUser {
  /** ID único (Google sub) */
  id: string;
  /** Email institucional */
  email: string;
  /** Nombre completo */
  name: string;
  /** Foto de perfil */
  picture?: string;
  /** Roles asignados */
  roles: MiuRole[];
  /** Permisos calculados */
  permissions: MiuPermission[];
  /** Hosted domain (null para cuentas con credenciales asignadas) */
  hd: string | null;
  /** Último login (ISO 8601) */
  lastLoginAt: string;
}

export interface MiuSession {
  /** User info */
  user: MiuUser;
  /** Access token (JWT) */
  accessToken: string;
  /** Refresh token (JWT) */
  refreshToken: string;
  /** Expiración access token (epoch ms) */
  accessExpiresAt: number;
  /** Expiración refresh token (epoch ms) */
  refreshExpiresAt: number;
  /** Session ID para revocación */
  sessionId: string;
}

// ==========================================
// Tokens de Terceros (Para Fase 2+)
// ==========================================

export interface ThirdPartyTokenSet {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
  expiresAt: number;
  scope: string;
  tokenType: 'Bearer';
  thirdPartyId: string;
}

export interface EncryptedTokenSet {
  iv: string;
  authTag: string;
  ciphertext: string;
  thirdPartyId: string;
  expiresAt: number;
}

// ==========================================
// Configuración de Sistemas Terceros
// ==========================================

export type ThirdPartyAdapterType = 'oidc' | 'saml-sp' | 'trusted-header' | 'admin-api';

export interface ThirdPartySystemConfig {
  id: string;
  name: string;
  description: string;
  icon: string;
  adapter: ThirdPartyAdapterType;
  launch: {
    type: 'iframe' | 'redirect' | 'sso-link';
    urlTemplate: string;
    iframeSandbox?: string;
    cspFrameAncestors?: string;
  };
  oidc?: {
    issuer: string;
    jwksUri: string;
    authorizationEndpoint: string;
    tokenEndpoint: string;
    revocationEndpoint?: string;
    userinfoEndpoint?: string;
    endSessionEndpoint?: string;
    clientId: string;
    clientSecret: string;
    scopes: string[];
    pkceRequired: boolean;
  };
  saml?: {
    entityId: string;
    acsUrl: string;
    certificate: string;
    privateKey: string;
  };
  headerTrust?: {
    targetUrl: string;
    headerName: string;
    hmacSecret?: string;
  };
  adminApi?: {
    baseUrl: string;
    serviceAccountToken: string;
    tokenEndpoint: string;
    userMapping: Record<string, string>;
  };
}

// ==========================================
// Utilidades de Tipos
// ==========================================

export function isMiuRole(role: string): role is MiuRole {
  return [
    'aspirante',
    'estudiante',
    'docente',
    'administrativo',
    'admisiones',
    'admin',
    'superadmin',
  ].includes(role);
}

export function isMiuPermission(perm: string): perm is MiuPermission {
  return [
    'profile:read',
    'profile:write',
    'carnet:read',
    'horario:read',
    'noticias:read',
    'servicios:read',
    'servicios:launch',
    'mapa:read',
    'evaluacion:read',
    'bienestar:read',
    'tramites:read',
    'tramites:write',
    'inscripcion:read',
    'inscripcion:write',
    'onboarding:read',
    'admin:users:read',
    'admin:users:write',
    'admin:roles:read',
    'admin:roles:write',
    'audit:read',
  ].includes(perm);
}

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