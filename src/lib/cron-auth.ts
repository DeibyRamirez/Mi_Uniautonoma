/** Autorización compartida para endpoints /api/cron/* (Bearer secret). */

import { timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';

/**
 * Secretos aceptados. Vercel Cron envía `Authorization: Bearer <CRON_SECRET>`
 * automáticamente si `CRON_SECRET` existe; `PROGRAMAS_SYNC_SECRET` permite
 * invocaciones manuales. Se acepta cualquiera de los dos configurados.
 */
function secretosCron(): string[] {
  return [
    process.env.PROGRAMAS_SYNC_SECRET?.trim(),
    process.env.CRON_SECRET?.trim(),
  ].filter((valor): valor is string => Boolean(valor));
}

export function secretoCronConfigurado(): string | null {
  return secretosCron()[0] ?? null;
}

export type ResultadoCron =
  | { ok: true }
  | { ok: false; status: number; error: string };

export function autorizarCron(request: NextRequest): ResultadoCron {
  const esperados = secretosCron();
  if (esperados.length === 0) {
    return {
      ok: false,
      status: 503,
      error: 'CRON_SECRET (o PROGRAMAS_SYNC_SECRET) no está configurado',
    };
  }

  const authorization = request.headers.get('authorization') ?? '';
  const token = authorization.toLowerCase().startsWith('bearer ')
    ? authorization.slice(7).trim()
    : (request.headers.get('x-cron-secret') ?? '').trim();
  if (!token) {
    return { ok: false, status: 401, error: 'No autorizado' };
  }

  const recibido = Buffer.from(token);
  const autorizado = esperados.some((esperado) => {
    const candidato = Buffer.from(esperado);
    return (
      recibido.length === candidato.length &&
      timingSafeEqual(recibido, candidato)
    );
  });
  if (!autorizado) {
    return { ok: false, status: 401, error: 'No autorizado' };
  }

  return { ok: true };
}

export function esInvocacionVercelCron(request: NextRequest): boolean {
  return (
    request.headers.get('user-agent')?.toLowerCase().includes('vercel-cron') ?? false
  );
}
