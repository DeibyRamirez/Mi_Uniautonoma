/**
 * Health Check - Endpoint para monitoreo y load balancers
 * GET /api/health
 * Retorna estado de la app y dependencias críticas
 */

import { NextResponse } from 'next/server';
import { getPublicJWK } from '@/lib/miu-jwt';

export async function GET() {
  const checks = {
    app: 'ok' as const,
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || 'unknown',
    environment: process.env.NODE_ENV || 'development',
    dependencies: {
      jwtKeys: 'unknown' as 'ok' | 'degraded' | 'down',
      googleOIDC: 'unknown' as 'ok' | 'degraded' | 'down',
    },
  };

  // Verificar claves JWT
  try {
    await getPublicJWK();
    checks.dependencies.jwtKeys = 'ok';
  } catch {
    checks.dependencies.jwtKeys = 'down';
  }

  // Verificar conectividad Google OIDC (solo DNS/TCP, no auth)
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    await fetch('https://www.googleapis.com/oauth2/v3/certs', {
      method: 'HEAD',
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timeout);
    checks.dependencies.googleOIDC = 'ok';
  } catch {
    checks.dependencies.googleOIDC = 'degraded';
  }

  // Determinar status general
  const allOk = Object.values(checks.dependencies).every((v) => v === 'ok');
  const anyDown = Object.values(checks.dependencies).some((v) => v === 'down');

  const status = allOk ? 200 : anyDown ? 503 : 200;

  return NextResponse.json(checks, { status });
}