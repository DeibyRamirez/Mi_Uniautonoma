'use server';

import { revalidatePath } from 'next/cache';
import { esAspirante, getCurrentUser } from '@/lib/auth';
import { marcarOnboardingAspiranteVisto } from '@/lib/auth/users';

/** Marca el onboarding como visto para que no se abra automáticamente otra vez. */
export async function completarOnboardingAspirante(): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user || !esAspirante(user)) return { ok: false };

  try {
    await marcarOnboardingAspiranteVisto(user.id);
    revalidatePath('/');
    return { ok: true };
  } catch (error) {
    console.error('[Onboarding] No se pudo marcar como visto:', error);
    return { ok: false };
  }
}
