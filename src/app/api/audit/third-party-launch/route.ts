/**
 * Audit Log - Lanzamiento a sistema tercero
 * POST /api/audit/third-party-launch
 * Body: { thirdPartyId: string }
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { auditLog, AuditEvents } from '@/lib/audit';

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  let thirdPartyId: string;
  try {
    const body = await request.json();
    thirdPartyId = body.thirdPartyId;
    if (!thirdPartyId || typeof thirdPartyId !== 'string') {
      throw new Error('Invalid thirdPartyId');
    }
  } catch {
    return NextResponse.json({ error: 'thirdPartyId requerido' }, { status: 400 });
  }

  await auditLog({
    eventType: AuditEvents.THIRD_PARTY_LAUNCH,
    userId: user.id,
    userEmail: user.email,
    ip: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown',
    userAgent: request.headers.get('user-agent') || 'unknown',
    success: true,
    metadata: {
      thirdPartyId,
      launchMode: 'new-tab',
    },
  });

  return NextResponse.json({ success: true });
}