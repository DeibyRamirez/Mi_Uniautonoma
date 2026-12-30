/** Autorización compartida para endpoints /api/cron/* (Bearer secret). */

import { timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';

export function secretoCronConfigurado(): string | null {
  return (
    process.env.PROGRAMAS_SYNC_SECRET?.trim() ||
    process.env.CRON_SECRET?.trim() ||
    null
  );
}

export type ResultadoCron =
  | { ok: true }
  | { ok: false; status: number; error: string };

export function autorizarCron(request: NextRequest): ResultadoCron {
  const esperado = secretoCronConfigurado();
  if (!esperado) {
    return {
      ok: false,
      status: 503,
      error: 'PROGRAMAS_SYNC_SECRET (o CRON_SECRET) no está configurado',
    };
  }

  const authorization = request.headers.get('authorization') ?? '';
  const token = authorization.toLowerCase().startsWith('bearer ')
    ? authorization.slice(7).trim()
    : (request.headers.get('x-cron-secret') ?? '').trim();
  if (!token) {
    return { ok: false, status: 401, error: 'No autorizado' };
  }

  const a = Buffer.from(token);
  const b = Buffer.from(esperado);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: 'No autorizado' };
  }

  return { ok: true };
}

export function esInvocacionVercelCron(request: NextRequest): boolean {
  return (
    request.headers.get('user-agent')?.toLowerCase().includes('vercel-cron') ?? false
  );
}
