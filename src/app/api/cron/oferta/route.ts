/**
 * Cron de sincronización de la oferta académica (una vez al día).
 * Protegido con Bearer token: PROGRAMAS_SYNC_SECRET o CRON_SECRET (Vercel Cron).
 *
 * GET/POST /api/cron/oferta
 */

import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { autorizarCron, esInvocacionVercelCron } from '@/lib/cron-auth';
import { sincronizarProgramas } from '@/lib/oferta/sync';

export const dynamic = 'force-dynamic';
// La API externa puede tardar hasta 10 s más el upsert en BD.
export const maxDuration = 60;

async function ejecutar(request: NextRequest): Promise<NextResponse> {
  const auth = autorizarCron(request);
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });
  }

  const disparadaPor = esInvocacionVercelCron(request) ? 'cron' : 'manual';

  try {
    const resultado = await sincronizarProgramas({ disparadaPor });
    revalidatePath('/admision');
    return NextResponse.json({ ok: true, ...resultado });
  } catch (error) {
    console.error('[Cron oferta] Error sincronizando:', error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Error desconocido',
      },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  return ejecutar(request);
}

export async function POST(request: NextRequest) {
  return ejecutar(request);
}
