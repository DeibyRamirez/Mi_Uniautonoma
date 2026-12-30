import { existsSync } from 'node:fs';
import { defineConfig } from 'drizzle-kit';

// Drizzle Kit se ejecuta fuera de Next.js: cargamos .env.local a mano.
for (const envFile of ['.env.local', '.env']) {
  if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
    break;
  }
}

// Las migraciones usan la conexión directa (sin PgBouncer).
const databaseUrl = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    'Falta DATABASE_URL_UNPOOLED (o DATABASE_URL). Ejecuta `neon env pull` antes de correr Drizzle Kit.',
  );
}

export default defineConfig({
  schema: './src/lib/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: databaseUrl },
  strict: true,
  verbose: true,
});
