/**
 * Asigna credenciales a un usuario (uso administrativo).
 *
 * La Universidad es quien crea la cuenta y asigna correo + contraseña.
 * El aspirante NO se registra aquí: solo completa su inscripción en /admision.
 *
 * Ejemplo:
 *   pnpm crear-usuario --correo aspirante@correo.com --password "ClaveSegura123" \
 *     --nombres Ana --apellidos Perez --rol aspirante
 *
 * La contraseña también puede pasarse en la variable USUARIO_PASSWORD
 * para no dejarla en el historial de la terminal.
 */

import { existsSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { getDb, getPool } from '../src/lib/db';
import { roles, usuarios, usuariosRoles } from '../src/lib/db/schema';
import { hashPassword } from '../src/lib/auth/password';

if (existsSync('.env.local')) {
  process.loadEnvFile('.env.local');
}

function parseArgs(argv: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith('--')) continue;
    const key = arg.slice(2);
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) {
      result[key] = 'true';
    } else {
      result[key] = value;
      i += 1;
    }
  }
  return result;
}

function fail(message: string): never {
  console.error(`Error: ${message}`);
  console.error(
    'Uso: pnpm crear-usuario --correo <correo> --password <contraseña> --nombres <nombres> --apellidos <apellidos> [--rol aspirante]',
  );
  process.exit(1);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const correo = (args.correo ?? '').trim().toLowerCase();
  const nombres = (args.nombres ?? '').trim();
  const apellidos = (args.apellidos ?? '').trim();
  const telefono = (args.telefono ?? '').trim() || null;
  const password = args.password ?? process.env.USUARIO_PASSWORD ?? '';
  const rolesSolicitados = (args.rol ?? 'aspirante')
    .split(',')
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);

  // Se permite un dominio sin punto (ej. admin@test) para cuentas internas.
  if (!/^[^\s@]+@[^\s@]+$/.test(correo)) fail('correo inválido');
  if (!nombres || !apellidos) fail('nombres y apellidos son obligatorios');
  if (password.length < 8) fail('la contraseña debe tener al menos 8 caracteres');
  if (rolesSolicitados.length === 0) fail('debe indicar al menos un rol');

  const db = getDb();
  const passwordHash = await hashPassword(password);

  const rolRows = await db.select().from(roles);
  const rolesByCodigo = new Map(rolRows.map((rol) => [rol.codigo, rol]));
  const rolesAsignar = rolesSolicitados.map((codigo) => {
    const rol = rolesByCodigo.get(codigo);
    if (!rol) fail(`el rol "${codigo}" no existe. Ejecuta primero pnpm db:seed`);
    return rol;
  });

  const existente = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(eq(usuarios.correo, correo))
    .limit(1);
  if (existente.length > 0) fail(`ya existe un usuario con el correo ${correo}`);

  const [creado] = await db
    .insert(usuarios)
    .values({
      correo,
      nombres,
      apellidos,
      telefono,
      passwordHash,
      metodoAuth: 'credenciales',
      estado: 'activo',
      correoVerificadoEn: new Date(),
    })
    .returning({ id: usuarios.id, correo: usuarios.correo });

  for (const rol of rolesAsignar) {
    await db.insert(usuariosRoles).values({ usuarioId: creado.id, rolId: rol.id });
  }

  console.log(
    `Usuario creado: ${creado.correo} (${creado.id}) con roles: ${rolesAsignar
      .map((r) => r.codigo)
      .join(', ')}`,
  );
}

main()
  .catch((error: unknown) => {
    console.error('No se pudo crear el usuario:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await getPool().end().catch(() => undefined);
  });
