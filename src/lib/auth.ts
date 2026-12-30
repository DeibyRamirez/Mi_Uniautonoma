/**
 * Autenticación - Obtiene el usuario actual desde la sesión cifrada.
 * Compatible con Server Components y Server Actions.
 *
 * El acceso demo (cookie base64) fue eliminado: solo es válida la sesión
 * `miu_session` firmada con nuestro JWT y cifrada por token-vault.
 */

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSessionFromCookieStore } from './token-vault';
import { obtenerUsuarioPorId, type UsuarioConRoles } from './auth/users';
import type { MiuUser } from '@/types/auth';

export const ROLES_ADMISION = ['admisiones', 'admin', 'superadmin'] as const;

export function tieneRolAdmision(roles: readonly string[]): boolean {
  return roles.some((rol) => (ROLES_ADMISION as readonly string[]).includes(rol));
}

/** Ruta inicial según el rol (los administradores van al panel de admisiones). */
export function rutaInicioPorRoles(roles: readonly string[]): string {
  return tieneRolAdmision(roles) ? '/admisiones' : '/';
}

/** Lee la sesión actual. */
export async function getCurrentUser(): Promise<MiuUser | null> {
  const cookieStore = await cookies();
  const session = await getSessionFromCookieStore(cookieStore);
  return session?.user ?? null;
}

/** Igual que getCurrentUser, pero redirige a /login si no hay sesión. */
export async function requireUser(): Promise<MiuUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}

/** Obtiene el access token actual (para llamadas a APIs internas) */
export async function getAccessToken(): Promise<string | null> {
  const cookieStore = await cookies();
  const session = await getSessionFromCookieStore(cookieStore);
  return session?.accessToken ?? null;
}

/** Verifica si el usuario tiene un permiso específico */
export async function hasPermission(permission: string): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  return user.permissions.includes(permission as never);
}

/** Verifica si el usuario tiene uno de los roles especificados */
export async function hasRole(...roles: string[]): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  return roles.some((role) => user.roles.includes(role as never));
}

/** Un aspirante activo (que aún no es estudiante) ve el onboarding de inscripción. */
export function esAspirante(user: MiuUser): boolean {
  return user.roles.includes('aspirante') && !user.roles.includes('estudiante');
}

/**
 * Exige un usuario con rol de admisiones para páginas del panel.
 * Revalida los roles contra la base de datos (no confía solo en el JWT).
 */
export async function requireAdmisiones(): Promise<{
  user: MiuUser;
  usuario: UsuarioConRoles;
}> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const usuario = await obtenerUsuarioPorId(user.id);
  if (!usuario || !tieneRolAdmision(usuario.roles)) {
    redirect('/');
  }
  return { user, usuario };
}

/** Versión para Server Actions: devuelve null si no es personal de admisiones. */
export async function obtenerUsuarioAdmisiones(): Promise<{
  user: MiuUser;
  usuario: UsuarioConRoles;
} | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  const usuario = await obtenerUsuarioPorId(user.id);
  if (!usuario || !tieneRolAdmision(usuario.roles)) return null;
  return { user, usuario };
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
