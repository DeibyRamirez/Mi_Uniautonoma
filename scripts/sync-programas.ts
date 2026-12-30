/**
 * Sincronización manual de la oferta académica (API → Neon Postgres).
 * Uso: pnpm sync:programas
 */

import { existsSync } from 'node:fs';
import { getPool } from '../src/lib/db';
import { sincronizarProgramas } from '../src/lib/oferta/sync';

if (existsSync('.env.local')) {
  process.loadEnvFile('.env.local');
}

async function main() {
  const resultado = await sincronizarProgramas({ disparadaPor: 'cli' });
  console.log(JSON.stringify(resultado, null, 2));
}

main()
  .catch((error: unknown) => {
    console.error(
      'Sincronización de programas falló:',
      error instanceof Error ? error.message : error,
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await getPool().end().catch(() => undefined);
  });
