/**
 * JWKS Endpoint - Claves públicas para validar tokens Mi Uniautónoma
 * GET /api/auth/jwks
 * Permite a terceros validar nuestros JWT sin compartir clave privada
 */

import { NextResponse } from 'next/server';
import { buildJWKSResponse } from '@/lib/miu-jwt';

export async function GET() {
  const jwks = await buildJWKSResponse();

  return NextResponse.json(jwks, {
    headers: {
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      'Content-Type': 'application/json',
    },
  });
}