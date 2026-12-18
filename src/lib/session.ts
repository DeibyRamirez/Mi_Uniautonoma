/**
 * Sesión - Utilidades legacy (demo) + re-export de tipos nuevos
 * @deprecated Usar @/lib/auth y @/types/auth para nueva implementación
 */

import {
  DEMO_EMAIL,
  INSTITUTIONAL_EMAIL_DOMAIN,
  SESSION_COOKIE,
} from './constants';

// Re-export constantes legacy
export { DEMO_EMAIL, INSTITUTIONAL_EMAIL_DOMAIN, SESSION_COOKIE };

// Tipos legacy (compatibilidad)
export interface DemoUser {
  email: string;
  name: string;
  program: string;
  role: string;
}

/**
 * @deprecated Usar validación de dominio en google-oidc.ts
 */
export function isInstitutionalEmail(email: string): boolean {
  const escaped = INSTITUTIONAL_EMAIL_DOMAIN.replace(/\./g, '\\.');
  return new RegExp(`^[^\\s@]+@${escaped}$`, 'i').test(email.trim());
}

/** @deprecated */
export function nameFromEmail(email: string): string {
  const local = email.trim().split('@')[0] ?? '';
  const parts = local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase());
  return parts.length > 0 ? parts.join(' ') : 'Estudiante Uniautónoma';
}

/** @deprecated */
export function createDemoUser(email: string): DemoUser {
  const clean = email.trim().toLowerCase();
  return {
    email: clean,
    name: nameFromEmail(clean),
    program: 'Estudiante de pregrado',
    role: 'Estudiante',
  };
}

/** @deprecated Usar token-vault.encryptSession */
export function encodeSession(user: DemoUser): string {
  return Buffer.from(JSON.stringify(user), 'utf8').toString('base64url');
}

/** @deprecated Usar token-vault.decryptSession */
export function decodeSession(value: string | null | undefined): DemoUser | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(value, 'base64url').toString('utf8'),
    );
    if (!parsed || typeof parsed !== 'object') return null;
    const candidate = parsed as Record<string, unknown>;
    if (
      typeof candidate.email !== 'string' ||
      typeof candidate.name !== 'string'
    ) {
      return null;
    }
    return {
      email: candidate.email,
      name: candidate.name,
      program:
        typeof candidate.program === 'string'
          ? candidate.program
          : 'Estudiante de pregrado',
      role: typeof candidate.role === 'string' ? candidate.role : 'Estudiante',
    };
  } catch {
    return null;
  }
}

// Re-export tipos nuevos para migración gradual
export type {
  MiuUser,
  MiuSession,
  MiuRole,
  MiuPermission,
  MiuJWTPayload,
} from '@/types/auth';