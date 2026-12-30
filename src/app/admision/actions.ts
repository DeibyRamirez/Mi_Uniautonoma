'use server';

import { randomBytes } from 'node:crypto';
import { headers } from 'next/headers';
import { after } from 'next/server';
import { getDb } from '@/lib/db';
import { correosSalientes, inscripciones } from '@/lib/db/schema';
import { inscripcionSchema } from '@/lib/admision/validation';
import { procesarCorreosPendientes } from '@/lib/email/outbox';
import {
  obtenerMunicipiosPorIds,
  obtenerProgramaPublicado,
} from '@/lib/oferta/queries';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { auditLog } from '@/lib/audit';

export interface ComprobanteInscripcion {
  programaTitulo: string;
  programaNivel: string;
  programaFacultad: string;
  modalidad: string;
  primerNombre: string;
  segundoNombre: string | null;
  primerApellido: string;
  segundoApellido: string | null;
  tipoDocumento: string;
  numeroDocumento: string;
  fechaExpedicionDocumento: string;
  municipioExpedicion: string;
  fechaNacimiento: string;
  municipioNacimiento: string;
  sexoBiologico: string;
  genero: string;
  direccionResidencia: string;
  municipioResidencia: string;
  celularPrincipal: string;
  celularAdicional: string;
  parentescoContacto: string;
  correo: string;
  requiereHomologacion: boolean;
}

export interface InscripcionState {
  status: 'idle' | 'success' | 'error';
  message?: string;
  radicado?: string;
  comprobante?: ComprobanteInscripcion;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
}

function getString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value : '';
}

function generarRadicado(): string {
  const anio = new Date().getFullYear();
  const sufijo = randomBytes(3).toString('hex').toUpperCase();
  return `INS-${anio}-${sufijo}`;
}

export async function enviarInscripcion(
  _prevState: InscripcionState,
  formData: FormData,
): Promise<InscripcionState> {
  // Honeypot: los bots suelen completar campos ocultos.
  if (getString(formData, 'sitioWeb')) {
    return { status: 'error', message: 'No se pudo procesar la solicitud.' };
  }

  const hdrs = await headers();
  const ip = getClientIp(hdrs);
  // 20 intentos / 10 min por IP (varias personas pueden compartir la misma red).
  const limit = checkRateLimit(`admision:${ip}`, 20, 10 * 60 * 1000);
  if (!limit.allowed) {
    return {
      status: 'error',
      message: 'Demasiadas solicitudes desde tu conexión. Inténtalo de nuevo en unos minutos.',
    };
  }

  const values: Record<string, string> = {
    programaId: getString(formData, 'programaId'),
    modalidad: getString(formData, 'modalidad'),
    numeroDocumento: getString(formData, 'numeroDocumento'),
    tipoDocumento: getString(formData, 'tipoDocumento'),
    fechaExpedicionDocumento: getString(formData, 'fechaExpedicionDocumento'),
    municipioExpedicionId: getString(formData, 'municipioExpedicionId'),
    sexoBiologico: getString(formData, 'sexoBiologico'),
    genero: getString(formData, 'genero'),
    primerNombre: getString(formData, 'primerNombre'),
    segundoNombre: getString(formData, 'segundoNombre'),
    primerApellido: getString(formData, 'primerApellido'),
    segundoApellido: getString(formData, 'segundoApellido'),
    fechaNacimiento: getString(formData, 'fechaNacimiento'),
    municipioNacimientoId: getString(formData, 'municipioNacimientoId'),
    direccionResidencia: getString(formData, 'direccionResidencia'),
    municipioResidenciaId: getString(formData, 'municipioResidenciaId'),
    celularPrincipal: getString(formData, 'celularPrincipal'),
    celularAdicional: getString(formData, 'celularAdicional'),
    parentescoContacto: getString(formData, 'parentescoContacto'),
    correo: getString(formData, 'correo'),
    correoConfirmacion: getString(formData, 'correoConfirmacion'),
    requiereHomologacion: formData.get('requiereHomologacion') === 'on' ? 'on' : '',
    consentimiento: formData.get('consentimiento') === 'on' ? 'on' : '',
  };

  const parsed = inscripcionSchema.safeParse({
    ...values,
    requiereHomologacion: values.requiereHomologacion === 'on',
    consentimiento: values.consentimiento === 'on',
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Revisa los campos marcados e inténtalo de nuevo.',
      fieldErrors: parsed.error.flatten().fieldErrors,
      values,
    };
  }

  const data = parsed.data;

  // Validaciones contra catálogos en BD (nunca confiar en etiquetas del cliente).
  let programa;
  try {
    programa = await obtenerProgramaPublicado(data.programaId);
  } catch (error) {
    console.error('[Admisión] Error consultando catálogo de programas:', error);
    return {
      status: 'error',
      message: 'No pudimos validar el programa académico. Inténtalo de nuevo en unos minutos.',
      values,
    };
  }

  if (!programa) {
    return {
      status: 'error',
      message: 'El programa académico seleccionado no está disponible.',
      fieldErrors: { programaId: ['Selecciona un programa disponible'] },
      values,
    };
  }
  if (!programa.modalidades.includes(data.modalidad)) {
    return {
      status: 'error',
      message: 'La modalidad seleccionada no está disponible para ese programa.',
      fieldErrors: { modalidad: ['Selecciona una modalidad válida'] },
      values,
    };
  }

  const municipioIds = [
    data.municipioNacimientoId,
    data.municipioExpedicionId,
    data.municipioResidenciaId,
  ];
  const idsUnicos = [...new Set(municipioIds)];
  let municipiosPorId: Map<number, string>;
  try {
    municipiosPorId = await obtenerMunicipiosPorIds(idsUnicos);
  } catch (error) {
    console.error('[Admisión] Error consultando municipios:', error);
    return {
      status: 'error',
      message: 'No pudimos validar los municipios seleccionados. Inténtalo de nuevo.',
      values,
    };
  }
  if (municipiosPorId.size !== idsUnicos.length) {
    return {
      status: 'error',
      message: 'Selecciona municipios válidos en los campos correspondientes.',
      values,
    };
  }

  const db = getDb();
  const maxIntentos = 3;

  for (let intento = 0; intento < maxIntentos; intento += 1) {
    const radicado = generarRadicado();
    try {
      // Inscripción + correo en cola (outbox) en una sola transacción.
      await db.transaction(async (tx) => {
        const [creada] = await tx
          .insert(inscripciones)
          .values({
          numeroRadicado: radicado,
          programaId: programa.id,
          modalidad: data.modalidad,
          programaTitulo: programa.titulo,
          programaNivel: programa.nivel,
          tipoDocumento: data.tipoDocumento,
          numeroDocumento: data.numeroDocumento,
          fechaExpedicionDocumento: data.fechaExpedicionDocumento,
          municipioExpedicionId: data.municipioExpedicionId,
          primerNombre: data.primerNombre,
          segundoNombre: data.segundoNombre,
          primerApellido: data.primerApellido,
          segundoApellido: data.segundoApellido,
          fechaNacimiento: data.fechaNacimiento,
          municipioNacimientoId: data.municipioNacimientoId,
          sexoBiologico: data.sexoBiologico,
          genero: data.genero,
          direccionResidencia: data.direccionResidencia,
          municipioResidenciaId: data.municipioResidenciaId,
          celularPrincipal: data.celularPrincipal,
          celularAdicional: data.celularAdicional,
          parentescoContacto: data.parentescoContacto,
          correo: data.correo,
          requiereHomologacion: data.requiereHomologacion,
          estado: 'enviada',
          consentimientoAceptadoEn: new Date(),
        })
          .returning({ id: inscripciones.id });

        await tx.insert(correosSalientes).values({
          tipo: 'inscripcion_recibida',
          destinatario: data.correo,
          // Solo referencia y radicado; el contenido se arma desde la BD al enviar.
          payload: { inscripcionId: creada.id, radicado },
        });
      });

      await auditLog({
        eventType: 'admision.inscripcion_enviada',
        userId: 'anonimo',
        userEmail: 'anonimo',
        ip,
        userAgent: hdrs.get('user-agent') || 'unknown',
        success: true,
        metadata: {
          radicado,
          programaId: programa.id,
          nivel: programa.nivel,
          homologacion: data.requiereHomologacion,
        },
      });

      // Envío inmediato del correo encolado (no bloquea ni hace fallar la
      // respuesta). Si falla, el cron diario /api/cron/correos lo reintenta.
      after(async () => {
        try {
          await procesarCorreosPendientes({ limite: 5 });
        } catch (error) {
          console.error('[Admisión] Error enviando correo de inscripción:', error);
        }
      });

      return {
        status: 'success',
        radicado,
        comprobante: {
          programaTitulo: programa.titulo,
          programaNivel: programa.nivel,
          programaFacultad: programa.facultad,
          modalidad: data.modalidad,
          primerNombre: data.primerNombre,
          segundoNombre: data.segundoNombre,
          primerApellido: data.primerApellido,
          segundoApellido: data.segundoApellido,
          tipoDocumento: data.tipoDocumento,
          numeroDocumento: data.numeroDocumento,
          fechaExpedicionDocumento: data.fechaExpedicionDocumento,
          municipioExpedicion:
            municipiosPorId.get(data.municipioExpedicionId) ?? '—',
          fechaNacimiento: data.fechaNacimiento,
          municipioNacimiento:
            municipiosPorId.get(data.municipioNacimientoId) ?? '—',
          sexoBiologico:
            data.sexoBiologico === 'femenino' ? 'Femenino' : 'Masculino',
          genero: data.genero,
          direccionResidencia: data.direccionResidencia,
          municipioResidencia:
            municipiosPorId.get(data.municipioResidenciaId) ?? '—',
          celularPrincipal: data.celularPrincipal,
          celularAdicional: data.celularAdicional,
          parentescoContacto: data.parentescoContacto,
          correo: data.correo,
          requiereHomologacion: data.requiereHomologacion,
        },
      };
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === '23505' && intento < maxIntentos - 1) continue;

      console.error('[Admisión] Error guardando inscripción:', error);
      await auditLog({
        eventType: 'admision.inscripcion_error',
        userId: 'anonimo',
        userEmail: 'anonimo',
        ip,
        userAgent: hdrs.get('user-agent') || 'unknown',
        success: false,
        errorCode: code || 'db_error',
        metadata: {},
      });
      return {
        status: 'error',
        message: 'No pudimos guardar tu inscripción en este momento. Inténtalo más tarde.',
        values,
      };
    }
  }

  return {
    status: 'error',
    message: 'No pudimos generar un radicado único. Inténtalo de nuevo.',
    values,
  };
}
