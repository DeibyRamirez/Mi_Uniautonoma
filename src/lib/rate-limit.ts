/**
 * Rate limiting básico en memoria (por proceso).
 * Suficiente para una instancia; si la app escala horizontalmente,
 * reemplazar el Map por Upstash Redis o una tabla en Postgres.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const globalForRateLimit = globalThis as unknown as {
  __miuRateLimitBuckets?: Map<string, Bucket>;
};

function getStore(): Map<string, Bucket> {
  if (!globalForRateLimit.__miuRateLimitBuckets) {
    globalForRateLimit.__miuRateLimitBuckets = new Map();
  }
  return globalForRateLimit.__miuRateLimitBuckets;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const store = getStore();
  const now = Date.now();

  // Limpieza ocasional para no crecer sin límite.
  if (store.size > 5_000) {
    for (const [storedKey, bucket] of store) {
      if (bucket.resetAt <= now) store.delete(storedKey);
    }
  }

  const current = store.get(key);
  if (!current || current.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return {
    allowed: true,
    remaining: limit - current.count,
    retryAfterSeconds: 0,
  };
}

export function resetRateLimit(key: string): void {
  getStore().delete(key);
}

export function getClientIp(headers: Headers): string {
  return (
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    headers.get('x-real-ip')?.trim() ||
    'local'
  );
}
