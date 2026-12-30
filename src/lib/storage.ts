/**
 * Neon Object Storage (S3-compatible) para documentos de admisión.
 *
 * El bucket es privado: el navegador nunca recibe credenciales. Las
 * operaciones se hacen desde el servidor con las variables AWS_* que
 * inyecta Neon (`neon deploy` / `neon env pull`). Neon exige addressing
 * path-style y firma SigV4.
 */

import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export const DEFAULT_STORAGE_BUCKET = 'uploads';

const globalForStorage = globalThis as unknown as {
  __miuNeonS3?: S3Client;
};

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `La variable ${name} no está configurada. Ejecuta \`neon deploy\` o \`neon env pull\` para cargar las variables de Neon en .env.local.`,
    );
  }
  return value;
}

/** Nombre del bucket declarado en neon.ts. */
export function getStorageBucket(): string {
  return process.env.NEON_STORAGE_BUCKET?.trim() || DEFAULT_STORAGE_BUCKET;
}

/**
 * Cliente S3 configurado explícitamente con las variables de Neon.
 * Se exige `forcePathStyle: true` (Neon no soporta virtual-hosted style).
 */
export function getS3Client(): S3Client {
  if (!globalForStorage.__miuNeonS3) {
    globalForStorage.__miuNeonS3 = new S3Client({
      endpoint: requireEnv('AWS_ENDPOINT_URL_S3'),
      region: requireEnv('AWS_REGION'),
      credentials: {
        accessKeyId: requireEnv('AWS_ACCESS_KEY_ID'),
        secretAccessKey: requireEnv('AWS_SECRET_ACCESS_KEY'),
      },
      forcePathStyle: true,
    });
  }
  return globalForStorage.__miuNeonS3;
}

/**
 * Las claves las genera el servidor. Se valida el formato para evitar
 * rutas vacías, traversal o caracteres de control antes de tocar el bucket.
 */
export function assertSafeObjectKey(key: string): void {
  const isValid =
    key.length > 0 &&
    key.length <= 1024 &&
    /^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(key) &&
    !key.includes('//') &&
    !key.split('/').some((segment) => segment === '.' || segment === '..');
  if (!isValid) {
    throw new Error('Clave de objeto inválida');
  }
}

export interface UploadObjectInput {
  key: string;
  body: Uint8Array;
  contentType: string;
  metadata?: Record<string, string>;
}

export async function uploadObject(input: UploadObjectInput): Promise<{ key: string; bucket: string }> {
  assertSafeObjectKey(input.key);
  const bucket = getStorageBucket();
  await getS3Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: input.key,
      Body: input.body,
      ContentType: input.contentType,
      Metadata: input.metadata,
    }),
  );
  return { key: input.key, bucket };
}

export interface DownloadedObject {
  bytes: Uint8Array;
  contentType?: string;
  contentLength?: number;
}

export async function downloadObject(key: string): Promise<DownloadedObject> {
  assertSafeObjectKey(key);
  const response = await getS3Client().send(
    new GetObjectCommand({ Bucket: getStorageBucket(), Key: key }),
  );
  if (!response.Body) {
    throw new Error(`El objeto ${key} no tiene contenido`);
  }
  const bytes = await response.Body.transformToByteArray();
  return {
    bytes,
    contentType: response.ContentType,
    contentLength: response.ContentLength,
  };
}

export async function deleteObject(key: string): Promise<void> {
  assertSafeObjectKey(key);
  await getS3Client().send(new DeleteObjectCommand({ Bucket: getStorageBucket(), Key: key }));
}

/**
 * URL firmada de corta duración para descarga. Se fuerza `attachment`
 * para que el navegador no renderice el archivo en el origen de la app.
 */
export async function getDownloadUrl(key: string, expiresInSeconds = 300): Promise<string> {
  assertSafeObjectKey(key);
  const ttl = Math.min(Math.max(expiresInSeconds, 30), 3600);
  return getSignedUrl(
    getS3Client(),
    new GetObjectCommand({
      Bucket: getStorageBucket(),
      Key: key,
      ResponseContentDisposition: 'attachment',
    }),
    { expiresIn: ttl },
  );
}

/** Comprueba acceso al bucket privado (usado por /api/health). */
export async function checkStorage(): Promise<void> {
  await getS3Client().send(new HeadBucketCommand({ Bucket: getStorageBucket() }), {
    abortSignal: AbortSignal.timeout(5_000),
  });
}
