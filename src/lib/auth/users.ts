/**
 * Consultas de usuarios y roles en Postgres (Neon).
 * Los roles efectivos SIEMPRE se leen de base de datos, nunca del correo.
 */

import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { roles, usuarios, usuariosRoles } from '@/lib/db/schema';
import { getDefaultPermissions } from '@/lib/miu-jwt';
import { isMiuRole, type MiuRole, type MiuUser } from '@/types/auth';

export type EstadoUsuario = (typeof usuarios.$inferSelect)['estado'];

export interface UsuarioConRoles {
  id: string;
  correo: string;
  nombres: string;
  apellidos: string;
  passwordHash: string | null;
  metodoAuth: (typeof usuarios.$inferSelect)['metodoAuth'];
  estado: EstadoUsuario;
  onboardingAspiranteVistoEn: Date | null;
  roles: MiuRole[];
  nombreCompleto: string;
}

const CAMPOS_USUARIO = {
  id: usuarios.id,
  correo: usuarios.correo,
  nombres: usuarios.nombres,
  apellidos: usuarios.apellidos,
  passwordHash: usuarios.passwordHash,
  metodoAuth: usuarios.metodoAuth,
  estado: usuarios.estado,
  onboardingAspiranteVistoEn: usuarios.onboardingAspiranteVistoEn,
};

async function cargarRoles(usuarioId: string): Promise<MiuRole[]> {
  const rows = await getDb()
    .select({ codigo: roles.codigo })
    .from(usuariosRoles)
    .innerJoin(roles, eq(usuariosRoles.rolId, roles.id))
    .where(eq(usuariosRoles.usuarioId, usuarioId));

  return rows
    .map((row) => row.codigo)
    .filter((codigo): codigo is MiuRole => isMiuRole(codigo));
}

function normalizarCorreo(correo: string): string {
  return correo.trim().toLowerCase();
}

export async function obtenerUsuarioPorCorreo(
  correo: string,
): Promise<UsuarioConRoles | null> {
  const filas = await getDb()
    .select(CAMPOS_USUARIO)
    .from(usuarios)
    .where(eq(usuarios.correo, normalizarCorreo(correo)))
    .limit(1);

  const fila = filas[0];
  if (!fila) return null;

  const usuarioRolesList = await cargarRoles(fila.id);
  return {
    ...fila,
    roles: usuarioRolesList,
    nombreCompleto: `${fila.nombres} ${fila.apellidos}`.trim(),
  };
}

export async function obtenerUsuarioPorId(
  id: string,
): Promise<UsuarioConRoles | null> {
  const filas = await getDb()
    .select(CAMPOS_USUARIO)
    .from(usuarios)
    .where(eq(usuarios.id, id))
    .limit(1);

  const fila = filas[0];
  if (!fila) return null;

  const usuarioRolesList = await cargarRoles(fila.id);
  return {
    ...fila,
    roles: usuarioRolesList,
    nombreCompleto: `${fila.nombres} ${fila.apellidos}`.trim(),
  };
}

export function aMiuUser(
  usuario: UsuarioConRoles,
  lastLoginAt = new Date().toISOString(),
): MiuUser {
  return {
    id: usuario.id,
    email: usuario.correo,
    name: usuario.nombreCompleto || usuario.correo,
    hd: null,
    roles: usuario.roles,
    permissions: getDefaultPermissions(usuario.roles),
    lastLoginAt,
  };
}

/** Actualiza el último acceso y devuelve el usuario listo para la sesión. */
export async function registrarAcceso(usuarioId: string): Promise<void> {
  await getDb()
    .update(usuarios)
    .set({ ultimoAccesoEn: new Date() })
    .where(eq(usuarios.id, usuarioId));
}

/**
 * Alta/actualización de un usuario que ingresa con Google institucional.
 * Si no existe se crea con rol `estudiante` (comportamiento histórico).
 */
export async function asegurarUsuarioGoogle(input: {
  email: string;
  name?: string;
  givenName?: string;
  familyName?: string;
}): Promise<UsuarioConRoles> {
  const correo = normalizarCorreo(input.email);
  const existente = await obtenerUsuarioPorCorreo(correo);
  if (existente) {
    if (existente.estado !== 'activo') {
      throw new Error('La cuenta está suspendida o inactiva');
    }
    return existente;
  }

  const db = getDb();
  const [rolEstudiante] = await db
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.codigo, 'estudiante'))
    .limit(1);
  if (!rolEstudiante) {
    throw new Error('Faltan los roles base. Ejecuta pnpm db:seed');
  }

  const partesNombre = (input.name ?? '').trim().split(/\s+/).filter(Boolean);
  const nombres = (input.givenName ?? partesNombre[0] ?? '').trim() || 'Usuario';
  const apellidos =
    (input.familyName ?? partesNombre.slice(1).join(' ')).trim() || 'Uniautónoma';

  await db
    .insert(usuarios)
    .values({
      correo,
      nombres,
      apellidos,
      metodoAuth: 'google_institucional',
      estado: 'activo',
      correoVerificadoEn: new Date(),
    })
    .onConflictDoNothing({ target: usuarios.correo });

  const creado = await obtenerUsuarioPorCorreo(correo);
  if (!creado) throw new Error('No se pudo crear el usuario institucional');

  if (creado.roles.length === 0) {
    await db
      .insert(usuariosRoles)
      .values({ usuarioId: creado.id, rolId: rolEstudiante.id })
      .onConflictDoNothing();
    return (await obtenerUsuarioPorCorreo(correo)) ?? { ...creado, roles: ['estudiante'] };
  }

  return creado;
}

export async function marcarOnboardingAspiranteVisto(usuarioId: string): Promise<void> {
  await getDb()
    .update(usuarios)
    .set({ onboardingAspiranteVistoEn: new Date() })
    .where(eq(usuarios.id, usuarioId));
}
