/**
 * Health Check - Endpoint para monitoreo y load balancers
 * GET /api/health
 * Retorna estado de la app y dependencias críticas
 */

import { NextResponse } from 'next/server';
import { getPublicJWK } from '@/lib/miu-jwt';
import { pingDatabase } from '@/lib/db';
import { estadoSincronizacionProgramas } from '@/lib/oferta/queries';
import { checkStorage } from '@/lib/storage';

export const dynamic = 'force-dynamic';

type DependencyStatus = 'unknown' | 'ok' | 'degraded' | 'down';

export async function GET() {
  const checks = {
    app: 'ok' as const,
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || 'unknown',
    environment: process.env.NODE_ENV || 'development',
    dependencies: {
      jwtKeys: 'unknown' as DependencyStatus,
      googleOIDC: 'unknown' as DependencyStatus,
      database: 'unknown' as DependencyStatus,
      objectStorage: 'unknown' as DependencyStatus,
      programasOferta: 'unknown' as DependencyStatus,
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

  // Verificar conexión a Lakebase Postgres (Neon)
  try {
    await pingDatabase();
    checks.dependencies.database = 'ok';
  } catch {
    checks.dependencies.database = 'down';
  }

  // Verificar acceso al bucket privado de Neon Object Storage
  try {
    await checkStorage();
    checks.dependencies.objectStorage = 'ok';
  } catch {
    checks.dependencies.objectStorage = 'down';
  }

  // Verificar que la sincronización de la oferta académica esté al día
  try {
    const sync = await estadoSincronizacionProgramas();
    checks.dependencies.programasOferta = sync.estado === 'ok' ? 'ok' : 'degraded';
  } catch {
    checks.dependencies.programasOferta = 'down';
  }

  // Determinar status general
  const allOk = Object.values(checks.dependencies).every((v) => v === 'ok');
  const anyDown = Object.values(checks.dependencies).some((v) => v === 'down');

  const status = allOk ? 200 : anyDown ? 503 : 200;

  return NextResponse.json(checks, { status });
}