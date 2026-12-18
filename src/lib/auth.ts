/**
 * Autenticación - Obtiene el usuario actual desde la sesión (producción O demo)
 * Compatible con Server Components y Server Actions.
 */

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSessionFromCookieStore } from './token-vault';
import { decodeSession, SESSION_COOKIE as DEMO_SESSION_COOKIE } from './session';
import { getDefaultPermissions } from './miu-jwt';
import type { MiuUser, MiuRole } from '@/types/auth';

// ==========================================
// Obtener usuario unificado (producción O demo)
// ==========================================

async function getUnifiedUser(): Promise<MiuUser | null> {
  const cookieStore = await cookies();

  // 1. Intentar sesión producción (encriptada)
  const session = await getSessionFromCookieStore(cookieStore);
  if (session?.user) {
    return session.user;
  }

  // 2. Intentar sesión demo (legacy base64)
  const demoSessionCookie = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
  if (demoSessionCookie) {
    const demoUser = decodeSession(demoSessionCookie);
    if (demoUser) {
      // Mapear DemoUser a MiuUser
      const roles: MiuRole[] =
        demoUser.role === 'Estudiante' ? ['estudiante'] : [demoUser.role.toLowerCase() as MiuRole];
      return {
        id: `demo-${demoUser.email}`,
        email: demoUser.email,
        name: demoUser.name,
        roles,
        permissions: getDefaultPermissions(roles),
        hd: 'uniautonoma.edu.co',
        lastLoginAt: new Date().toISOString(),
      };
    }
  }

  return null;
}

/** Lee la sesión actual (producción O demo). */
export async function getCurrentUser(): Promise<MiuUser | null> {
  return getUnifiedUser();
}

/** Igual que getCurrentUser, pero redirige a /login si no hay sesión. */
export async function requireUser(): Promise<MiuUser> {
  const user = await getUnifiedUser();
  if (!user) redirect('/login');
  return user;
}

/** Obtiene el access token actual (para llamadas a APIs internas) */
export async function getAccessToken(): Promise<string | null> {
  const cookieStore = await cookies();

  // Producción
  const session = await getSessionFromCookieStore(cookieStore);
  if (session?.accessToken) return session.accessToken;

  // Demo: no hay access token real, retornar identificador
  const demoSessionCookie = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
  if (demoSessionCookie) {
    const demoUser = decodeSession(demoSessionCookie);
    if (demoUser) return `demo-${demoUser.email}`;
  }

  return null;
}

/** Verifica si el usuario tiene un permiso específico */
export async function hasPermission(permission: string): Promise<boolean> {
  const user = await getUnifiedUser();
  if (!user) return false;
  return user.permissions.includes(permission as never);
}

/** Verifica si el usuario tiene uno de los roles especificados */
export async function hasRole(...roles: string[]): Promise<boolean> {
  const user = await getUnifiedUser();
  if (!user) return false;
  return roles.some((role) => user.roles.includes(role as never));
}

/** Obtiene headers de autenticación para llamadas internas */
export async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await getAccessToken();
  if (!token) return {};

  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}
