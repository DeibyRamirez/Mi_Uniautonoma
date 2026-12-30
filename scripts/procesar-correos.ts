/**
 * Procesa la cola de correos salientes usando Resend.
 * Uso: pnpm correos:procesar
 */

import { existsSync } from 'node:fs';
import { getPool } from '../src/lib/db';
import { procesarCorreosPendientes } from '../src/lib/email/outbox';

if (existsSync('.env.local')) {
  process.loadEnvFile('.env.local');
}

async function main() {
  const resultado = await procesarCorreosPendientes({ limite: 50 });
  console.log(JSON.stringify(resultado, null, 2));
  if (!resultado.configurado) {
    console.log(
      'Resend no está configurado: define RESEND_API_KEY y CORREO_DESDE (o EMAIL_FROM) en .env.local. Los correos quedan pendientes en correos_salientes.',
    );
  }
}

main()
  .catch((error: unknown) => {
    console.error(
      'Procesamiento de correos falló:',
      error instanceof Error ? error.message : error,
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await getPool().end().catch(() => undefined);
  });
