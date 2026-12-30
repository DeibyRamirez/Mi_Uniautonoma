/**
 * Cliente de Lakebase Postgres en Neon.
 *
 * Se usa `pg` (node-postgres) porque la app corre en el runtime Node.js de
 * Next.js. La URL `DATABASE_URL` es la conexión pooled de Neon; las
 * migraciones usan `DATABASE_URL_UNPOOLED` (ver drizzle.config.ts).
 */

import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

type Database = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __miuNeonPool?: Pool;
  __miuNeonDb?: Database;
};

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      'DATABASE_URL no está configurada. Ejecuta `neon deploy` o `neon env pull` para cargar las variables de Neon en .env.local.',
    );
  }

  return new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    query_timeout: 5_000,
  });
}

/** Pool compartido (se reutiliza entre recargas en desarrollo). */
export function getPool(): Pool {
  if (!globalForDb.__miuNeonPool) {
    globalForDb.__miuNeonPool = createPool();
  }
  return globalForDb.__miuNeonPool;
}

/** Instancia de Drizzle con el esquema tipado. */
export function getDb(): Database {
  if (!globalForDb.__miuNeonDb) {
    globalForDb.__miuNeonDb = drizzle(getPool(), { schema });
  }
  return globalForDb.__miuNeonDb;
}

/** Comprueba conectividad con la base de datos (usado por /api/health). */
export async function pingDatabase(): Promise<void> {
  await getPool().query({ text: 'SELECT 1' });
}

export * as schema from './schema';
