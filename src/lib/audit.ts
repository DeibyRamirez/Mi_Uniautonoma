/**
 * Audit Logging - Registro inmutable de eventos de seguridad
 * Sanitiza automáticamente datos sensibles antes de loggear
 */

import type { NextRequest } from 'next/server';

export interface AuditEvent {
  eventId: string;
  timestamp: string;
  service: string;
  environment: string;
  eventType: string;
  userId: string;
  userEmail: string;
  ip: string;
  userAgent: string;
  success: boolean;
  errorCode?: string;
  metadata: Record<string, unknown>;
}

export const AuditEvents = {
  USER_LOGIN: 'user.login',
  USER_LOGOUT: 'user.logout',
  USER_LOGIN_FAILED: 'user.login_failed',
  TOKEN_REFRESH: 'token.refresh',
  TOKEN_REFRESH_FAILED: 'token.refresh_failed',
  THIRD_PARTY_AUTH_INIT: 'third_party.auth_initiated',
  THIRD_PARTY_AUTH_SUCCESS: 'third_party.auth_completed',
  THIRD_PARTY_AUTH_FAILED: 'third_party.auth_failed',
  THIRD_PARTY_LAUNCH: 'third_party.launch',
  THIRD_PARTY_REVOKE: 'third_party.token_revoked',
  SECURITY_SUSPICIOUS: 'security.suspicious_activity',
  SECURITY_RATE_LIMIT: 'security.rate_limit_exceeded',
} as const;

export type AuditEventType = (typeof AuditEvents)[keyof typeof AuditEvents];

const SERVICE_NAME = 'mi-uniautonoma-pwa';
const ENVIRONMENT = process.env.NODE_ENV || 'development';
const AUDIT_ENDPOINT = process.env.AUDIT_LOG_ENDPOINT;
const AUDIT_API_KEY = process.env.AUDIT_LOG_API_KEY;

const SENSITIVE_FIELDS = new Set([
  'accessToken',
  'refreshToken',
  'idToken',
  'codeVerifier',
  'codeChallenge',
  'clientSecret',
  'password',
  'secret',
  'privateKey',
  'authorization',
  'cookie',
  'set-cookie',
  'authorization_code',
  'refresh_token',
  'access_token',
  'id_token',
]);

function sanitizeMetadata(metadata: Record<string, unknown>): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(metadata)) {
    const lowerKey = key.toLowerCase();

    if (SENSITIVE_FIELDS.has(lowerKey)) {
      sanitized[key] = '[REDACTED]';
      continue;
    }

    if (value && typeof value === 'object' && !Array.isArray(value)) {
      sanitized[key] = sanitizeMetadata(value as Record<string, unknown>);
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map((v) =>
        v && typeof v === 'object' ? sanitizeMetadata(v as Record<string, unknown>) : v
      );
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

export async function auditLog(event: Omit<AuditEvent, 'eventId' | 'timestamp' | 'service' | 'environment'>): Promise<void> {
  const auditEvent: AuditEvent = {
    ...event,
    eventId: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    service: SERVICE_NAME,
    environment: ENVIRONMENT,
    metadata: sanitizeMetadata(event.metadata || {}),
  };

  if (ENVIRONMENT === 'production' && AUDIT_ENDPOINT && AUDIT_API_KEY) {
    try {
      await fetch(AUDIT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${AUDIT_API_KEY}`,
        },
        body: JSON.stringify(auditEvent),
        keepalive: true,
      });
    } catch (error) {
      console.error('[AUDIT] Failed to send to endpoint:', error);
      console.log('[AUDIT]', JSON.stringify(auditEvent));
    }
  } else {
    console.log('[AUDIT]', JSON.stringify(auditEvent));
  }
}

export async function auditRateLimit(
  request: NextRequest,
  identifier: string,
  limit: number,
  windowMs: number
): Promise<void> {
  await auditLog({
    eventType: AuditEvents.SECURITY_RATE_LIMIT,
    userId: 'unknown',
    userEmail: 'unknown',
    ip: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown',
    userAgent: request.headers.get('user-agent') || 'unknown',
    success: false,
    errorCode: 'rate_limit_exceeded',
    metadata: {
      identifier,
      limit,
      windowMs,
      path: request.nextUrl.pathname,
      method: request.method,
    },
  });
}

export async function auditThirdPartyLaunch(
  request: NextRequest,
  userId: string,
  userEmail: string,
  thirdPartyId: string
): Promise<void> {
  await auditLog({
    eventType: AuditEvents.THIRD_PARTY_LAUNCH,
    userId,
    userEmail,
    ip: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown',
    userAgent: request.headers.get('user-agent') || 'unknown',
    success: true,
    metadata: {
      thirdPartyId,
      path: request.nextUrl.pathname,
    },
  });
}