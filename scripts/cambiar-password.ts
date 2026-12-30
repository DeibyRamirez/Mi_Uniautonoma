/**
 * Cambia (o restablece) la contraseña de un usuario con credenciales.
 *
 * Ejemplo:
 *   pnpm cambiar-password --correo admin@test --password "NuevaClave2027"
 *
 * También acepta USUARIO_PASSWORD para no dejar la contraseña en el historial.
 */

import { existsSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { getDb, getPool } from '../src/lib/db';
import { usuarios } from '../src/lib/db/schema';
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

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const correo = (args.correo ?? '').trim().toLowerCase();
  const password = args.password ?? process.env.USUARIO_PASSWORD ?? '';

  if (!/^[^\s@]+@[^\s@]+$/.test(correo)) {
    throw new Error('Correo inválido');
  }
  if (password.length < 8) {
    throw new Error('La contraseña debe tener al menos 8 caracteres');
  }

  const passwordHash = await hashPassword(password);
  const filas = await getDb()
    .update(usuarios)
    .set({ passwordHash, debeCambiarPassword: false, actualizadoEn: new Date() })
    .where(eq(usuarios.correo, correo))
    .returning({ id: usuarios.id, correo: usuarios.correo });

  if (filas.length === 0) {
    throw new Error(`No existe un usuario con el correo ${correo}`);
  }
  console.log(`Contraseña actualizada para ${filas[0].correo}.`);
}

main()
  .catch((error: unknown) => {
    console.error(
      'No se pudo cambiar la contraseña:',
      error instanceof Error ? error.message : error,
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await getPool().end().catch(() => undefined);
  });
