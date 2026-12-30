/**
 * Cron de envío de correos en cola (outbox → Resend). Una vez al día como
 * respaldo: el envío inicial se hace al registrar la inscripción.
 * Protegido con Bearer token (PROGRAMAS_SYNC_SECRET o CRON_SECRET).
 *
 * GET/POST /api/cron/correos
 */

import { NextRequest, NextResponse } from 'next/server';
import { autorizarCron } from '@/lib/cron-auth';
import { procesarCorreosPendientes } from '@/lib/email/outbox';

export const dynamic = 'force-dynamic';
// Envía hasta 20 correos en secuencia; evita cortes por el límite por defecto.
export const maxDuration = 60;

async function ejecutar(request: NextRequest): Promise<NextResponse> {
  const auth = autorizarCron(request);
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });
  }

  try {
    const resultado = await procesarCorreosPendientes({ limite: 20 });
    return NextResponse.json({ ok: true, ...resultado });
  } catch (error) {
    console.error('[Cron correos] Error procesando cola:', error);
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
