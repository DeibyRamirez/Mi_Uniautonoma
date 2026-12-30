'use server';

import { createHash } from 'node:crypto';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { obtenerUsuarioAdmisiones } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { auditoria, inscripciones } from '@/lib/db/schema';
import { ESTADOS_REVISION } from '@/lib/admision/estados';
import {
  encolarCorreoInscripcion,
  procesarCorreosPendientes,
} from '@/lib/email/outbox';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export interface RevisionState {
  status: 'idle' | 'success' | 'error';
  message?: string;
}

export type ReenvioCorreoState = RevisionState;

const revisionSchema = z.object({
  id: z.string().uuid('Inscripción inválida'),
  estado: z.enum(ESTADOS_REVISION, { error: 'Selecciona un estado válido' }),
  observaciones: z
    .string()
    .trim()
    .max(1000, 'Las observaciones no pueden superar 1000 caracteres')
    .refine((valor) => !/[<>]/.test(valor), {
      message: 'Las observaciones no admiten etiquetas HTML',
    })
    .optional()
    .transform((valor) => (valor ? valor : null)),
});

export async function actualizarEstadoInscripcion(
  _prevState: RevisionState,
  formData: FormData,
): Promise<RevisionState> {
  // Autorización revalidada contra BD (no basta con el JWT).
  const auth = await obtenerUsuarioAdmisiones();
  if (!auth) {
    return { status: 'error', message: 'No autorizado para realizar esta acción.' };
  }

  const hdrs = await headers();
  const ip = getClientIp(hdrs);
  const rate = checkRateLimit(`admin-revision:${auth.user.id}`, 30, 60_000);
  if (!rate.allowed) {
    return {
      status: 'error',
      message: `Demasiadas acciones seguidas. Espera ${rate.retryAfterSeconds} s antes de reintentar.`,
    };
  }

  const parsed = revisionSchema.safeParse({
    id: typeof formData.get('id') === 'string' ? formData.get('id') : '',
    estado: typeof formData.get('estado') === 'string' ? formData.get('estado') : '',
    observaciones:
      typeof formData.get('observaciones') === 'string'
        ? formData.get('observaciones')
        : '',
  });
  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Datos de revisión inválidos.',
    };
  }

  const { id, estado, observaciones } = parsed.data;
  const db = getDb();

  try {
    const [actual] = await db
      .select({ id: inscripciones.id, estado: inscripciones.estado })
      .from(inscripciones)
      .where(eq(inscripciones.id, id))
      .limit(1);

    if (!actual) {
      return { status: 'error', message: 'La inscripción no existe.' };
    }
    if (actual.estado === 'borrador') {
      return {
        status: 'error',
        message: 'Una inscripción en borrador no puede revisarse.',
      };
    }

    const ipHash = createHash('sha256').update(ip).digest('hex');

    await db.transaction(async (tx) => {
      await tx
        .update(inscripciones)
        .set({
          estado,
          revisadoPor: auth.usuario.id,
          revisadoEn: new Date(),
          observacionesRevision: observaciones,
        })
        .where(eq(inscripciones.id, id));

      await tx.insert(auditoria).values({
        usuarioId: auth.usuario.id,
        accion: 'admision.estado_actualizado',
        entidad: 'inscripcion',
        entidadId: id,
        datos: {
          estadoAnterior: actual.estado,
          estadoNuevo: estado,
          conObservaciones: Boolean(observaciones),
        },
        ipHash,
      });
    });

    revalidatePath('/admisiones');
    revalidatePath(`/admisiones/${id}`);
    return { status: 'success', message: 'Revisión guardada correctamente.' };
  } catch (error) {
    console.error('[Admisiones] Error actualizando estado:', error);
    return {
      status: 'error',
      message: 'No se pudo guardar la revisión. Inténtalo de nuevo.',
    };
  }
}

const reenvioSchema = z.object({
  id: z.string().uuid('Inscripción inválida'),
});

/** Re-encola el correo de confirmación de una inscripción. */
export async function reenviarCorreoInscripcion(
  _prevState: ReenvioCorreoState,
  formData: FormData,
): Promise<ReenvioCorreoState> {
  const auth = await obtenerUsuarioAdmisiones();
  if (!auth) {
    return { status: 'error', message: 'No autorizado para realizar esta acción.' };
  }

  const hdrs = await headers();
  const ip = getClientIp(hdrs);
  const rate = checkRateLimit(`admin-reenvio:${auth.user.id}`, 15, 10 * 60_000);
  if (!rate.allowed) {
    return {
      status: 'error',
      message: `Demasiados reenvíos seguidos. Espera ${rate.retryAfterSeconds} s antes de reintentar.`,
    };
  }

  const parsed = reenvioSchema.safeParse({
    id: typeof formData.get('id') === 'string' ? formData.get('id') : '',
  });
  if (!parsed.success) {
    return { status: 'error', message: 'Inscripción inválida.' };
  }

  const db = getDb();
  try {
    const [inscripcion] = await db
      .select({
        id: inscripciones.id,
        numeroRadicado: inscripciones.numeroRadicado,
        correo: inscripciones.correo,
      })
      .from(inscripciones)
      .where(eq(inscripciones.id, parsed.data.id))
      .limit(1);

    if (!inscripcion) {
      return { status: 'error', message: 'La inscripción no existe.' };
    }

    const resultado = await encolarCorreoInscripcion(
      inscripcion.id,
      inscripcion.numeroRadicado ?? '',
      inscripcion.correo,
    );
    if (!resultado.ok) {
      return {
        status: 'error',
        message: resultado.message ?? 'No se pudo encolar el correo.',
      };
    }

    const ipHash = createHash('sha256').update(ip).digest('hex');
    await db.insert(auditoria).values({
      usuarioId: auth.usuario.id,
      accion: 'admision.correo_encolado',
      entidad: 'inscripcion',
      entidadId: inscripcion.id,
      datos: { reenvio: true },
      ipHash,
    });

    // Intenta enviarlo de inmediato; si falla queda en cola para el cron diario.
    try {
      await procesarCorreosPendientes({ limite: 5 });
    } catch (error) {
      console.error('[Admisiones] Error procesando correo reenviado:', error);
    }

    revalidatePath(`/admisiones/${inscripcion.id}`);
    return { status: 'success', message: 'Correo encolado para envío.' };
  } catch (error) {
    console.error('[Admisiones] Error encolando correo:', error);
    return {
      status: 'error',
      message: 'No se pudo encolar el correo. Inténtalo de nuevo.',
    };
  }
}
