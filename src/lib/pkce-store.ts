/**
 * PKCE Store - Almacenamiento server-side de code_verifier y state
 * En producción: usar Redis/KV con TTL automático
 * En desarrollo: Map en memoria con cleanup periódico
 */

export interface PKCEData {
  codeVerifier: string;
  codeChallenge: string;
  nonce: string;
  createdAt: number;
  redirectUrl: string;
  // Para desarrollo: tracking de uso
  usedAt?: number;
  useCount?: number;
}

// En producción, reemplazar con Redis/KV
// import { kv } from '@vercel/kv';

class PKCEStoreImpl {
  private store = new Map<string, PKCEData>();
  private cleanupInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    // Cleanup cada 5 minutos
    this.cleanupInterval = setInterval(() => this.cleanup(), 5 * 60 * 1000);
  }

  async save(state: string, data: PKCEData): Promise<void> {
    // En producción: await kv.set(`pkce:${state}`, data, { ex: 600 }); // 10 min TTL
    this.store.set(state, data);
  }

  async consume(state: string): Promise<PKCEData | null> {
    const data = this.store.get(state);
    if (!data) return null;

    // En desarrollo: tolerante a reintentos (hasta 3 usos en 10 min)
    if (process.env.NODE_ENV === 'development') {
      const now = Date.now();
      const useCount = (data.useCount || 0) + 1;
      const createdAt = data.createdAt || 0;

      // Verificar TTL y límite de usos
      if (now - createdAt > 10 * 60 * 1000 || useCount > 3) {
        this.store.delete(state);
        return null;
      }

      // Actualizar tracking y permitir reuso
      data.useCount = useCount;
      data.usedAt = Date.now();
      return data;
    }

    // Producción: one-time use
    this.store.delete(state);
    return data;
  }

  async get(state: string): Promise<PKCEData | null> {
    // En producción: return await kv.get<PKCEData>(`pkce:${state}`) || null;
    return this.store.get(state) || null;
  }

  private cleanup(): void {
    const now = Date.now();
    const TTL = 10 * 60 * 1000; // 10 min
    for (const [state, data] of this.store.entries()) {
      if (now - data.createdAt > TTL) {
        this.store.delete(state);
      }
    }
  }

  stop(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }
}

export const PKCEStore = new PKCEStoreImpl();

// Para testing: exportar método de limpieza
export function clearPKCEStore(): void {
  PKCEStore['store'].clear();
}