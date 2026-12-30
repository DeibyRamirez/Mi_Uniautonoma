/**
 * Verificación end-to-end de Neon desde el código de la app.
 *
 * - Postgres: INSERT + SELECT + DELETE sobre `auditoria` (sin tocar datos reales).
 * - Object Storage: PUT + GET + URL firmada + DELETE en el bucket privado.
 *
 * Uso: pnpm verify:neon (carga .env.local automáticamente).
 */

import { createHash, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { getDb, getPool, pingDatabase } from '../src/lib/db';
import { auditoria } from '../src/lib/db/schema';
import {
  deleteObject,
  downloadObject,
  getDownloadUrl,
  uploadObject,
} from '../src/lib/storage';

if (existsSync('.env.local')) {
  process.loadEnvFile('.env.local');
}

async function main() {
  const db = getDb();
  const runId = randomUUID();
  const objectKey = `diagnostico/verify-neon-${runId}.txt`;
  const payload = new TextEncoder().encode(`verificacion-neon ${runId}`);
  let auditoriaId: number | undefined;
  let objectUploaded = false;

  try {
    // 1. Postgres: conectividad y versión
    await pingDatabase();
    const versionResult = await getPool().query<{ version: string }>('SELECT version() AS version');
    const version = versionResult.rows[0]?.version?.split(' ').slice(0, 2).join(' ') ?? 'desconocida';
    console.log(`[db] ping ok · ${version}`);

    // 2. Postgres: escritura y lectura reales (tabla de auditoría, sin PII)
    const [fila] = await db
      .insert(auditoria)
      .values({
        accion: 'verificacion.neon',
        entidad: 'diagnostico',
        entidadId: runId,
        datos: { runId },
      })
      .returning({ id: auditoria.id, entidadId: auditoria.entidadId });

    auditoriaId = fila.id;
    const [leida] = await db
      .select({ id: auditoria.id, entidadId: auditoria.entidadId })
      .from(auditoria)
      .where(eq(auditoria.id, fila.id));
    if (!leida || leida.entidadId !== runId) {
      throw new Error('El registro insertado no se pudo leer de vuelta');
    }
    console.log(`[db] insert/select ok · auditoria=${leida.id}`);

    // 3. Object Storage: subida al bucket privado
    const sha256 = createHash('sha256').update(payload).digest('hex');
    const uploaded = await uploadObject({
      key: objectKey,
      body: payload,
      contentType: 'text/plain; charset=utf-8',
      metadata: { sha256 },
    });
    objectUploaded = true;
    console.log(`[storage] put ok · bucket=${uploaded.bucket} · key=${uploaded.key}`);

    // 4. Lectura directa y comparación byte a byte
    const downloaded = await downloadObject(objectKey);
    const downloadedHash = createHash('sha256').update(downloaded.bytes).digest('hex');
    if (downloadedHash !== sha256) {
      throw new Error('El contenido descargado no coincide con el subido');
    }
    console.log(`[storage] get ok · ${downloaded.bytes.byteLength} bytes · sha256=${sha256.slice(0, 12)}…`);

    // 5. URL firmada de descarga
    const signedUrl = await getDownloadUrl(objectKey, 60);
    const response = await fetch(signedUrl);
    if (!response.ok) {
      throw new Error(`La URL firmada respondió HTTP ${response.status}`);
    }
    const fromUrl = new Uint8Array(await response.arrayBuffer());
    if (Buffer.compare(Buffer.from(fromUrl), Buffer.from(payload)) !== 0) {
      throw new Error('El contenido descargado por URL firmada no coincide');
    }
    console.log(`[storage] url firmada ok · HTTP ${response.status} · ${fromUrl.byteLength} bytes`);
  } finally {
    if (auditoriaId) {
      await db.delete(auditoria).where(eq(auditoria.id, auditoriaId)).catch(() => undefined);
    }
    if (objectUploaded) {
      await deleteObject(objectKey).catch(() => undefined);
    }
    await getPool().end().catch(() => undefined);
  }

  console.log('Verificación Neon completa: Postgres y Object Storage OK.');
}

main().catch((error: unknown) => {
  console.error('Verificación Neon falló:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
