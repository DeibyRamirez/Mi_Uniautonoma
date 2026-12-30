/**
 * Outbox de correos: los correos se encolan en la misma transacción que la
 * inscripción y se envían después con Resend (patrón outbox + reintentos).
 *
 * El contenido del correo se arma al momento del envío consultando la
 * inscripción en la base de datos (los datos personales no se duplican en la
 * cola; solo se guarda la referencia y el radicado).
 */

import { and, asc, count, desc, eq, or, sql, type SQL } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { correosSalientes, inscripciones } from '@/lib/db/schema';
import { obtenerDetalleInscripcion } from '@/lib/admision/admin';
import { enviarCorreo, resendConfigurado } from './resend';
import {
  construirCorreoInscripcionRecibida,
  type CorreoArmado,
} from './templates/inscripcion-recibida';

const MAX_INTENTOS = 5;
const RECLAMO_MS = 5 * 60 * 1000;
export const TIPO_CORREO_INSCRIPCION = 'inscripcion_recibida';

export interface ResumenCorreos {
  configurado: boolean;
  pendientes: number;
  procesados: number;
  enviados: number;
  fallidos: number;
}

async function resolverCorreoInscripcion(payload: unknown): Promise<CorreoArmado> {
  const datos = (payload ?? {}) as Record<string, unknown>;
  let inscripcionId =
    typeof datos.inscripcionId === 'string' ? datos.inscripcionId : null;
  const radicado =
    typeof datos.radicado === 'string' ? datos.radicado : null;

  // Compatibilidad con correos antiguos que solo guardaban el radicado.
  if (!inscripcionId && radicado) {
    const [fila] = await getDb()
      .select({ id: inscripciones.id })
      .from(inscripciones)
      .where(eq(inscripciones.numeroRadicado, radicado))
      .limit(1);
    inscripcionId = fila?.id ?? null;
  }

  if (!inscripcionId) {
    throw new Error('Payload de correo inválido: falta inscripcionId');
  }

  const detalle = await obtenerDetalleInscripcion(inscripcionId);
  if (!detalle) {
    throw new Error(`No existe la inscripción ${inscripcionId} para el correo`);
  }

  const municipio = (id: number | null) =>
    id ? (detalle.municipios.get(id) ?? null) : null;

  return construirCorreoInscripcionRecibida({
    radicado: detalle.numeroRadicado ?? radicado ?? '—',
    fechaInscripcion: detalle.creadaEn,
    programa: {
      titulo: detalle.programaTitulo ?? 'Sin programa registrado',
      nivel: detalle.programaNivel ?? '—',
      facultad: detalle.programaFacultad,
      modalidad: detalle.modalidad ?? '—',
      duracion: detalle.programaDuracion,
      creditos: detalle.programaCreditos,
    },
    persona: {
      primerNombre: detalle.primerNombre,
      segundoNombre: detalle.segundoNombre,
      primerApellido: detalle.primerApellido,
      segundoApellido: detalle.segundoApellido,
      tipoDocumento: detalle.tipoDocumento,
      numeroDocumento: detalle.numeroDocumento,
      fechaExpedicionDocumento: detalle.fechaExpedicionDocumento,
      municipioExpedicion: municipio(detalle.municipioExpedicionId),
      fechaNacimiento: detalle.fechaNacimiento,
      municipioNacimiento: municipio(detalle.municipioNacimientoId),
      sexoBiologico: detalle.sexoBiologico === 'femenino' ? 'Femenino' : 'Masculino',
      genero: detalle.genero,
    },
    contacto: {
      correo: detalle.correo,
      celularPrincipal: detalle.celularPrincipal,
      celularAdicional: detalle.celularAdicional,
      parentescoContacto: detalle.parentescoContacto,
      direccionResidencia: detalle.direccionResidencia,
      municipioResidencia: municipio(detalle.municipioResidenciaId),
    },
    requiereHomologacion: detalle.requiereHomologacion,
    consentimientoAceptadoEn: detalle.consentimientoAceptadoEn,
  });
}

async function armarCorreo(tipo: string, payload: unknown): Promise<CorreoArmado> {
  if (tipo === TIPO_CORREO_INSCRIPCION) {
    return resolverCorreoInscripcion(payload);
  }
  throw new Error(`Tipo de correo no soportado: ${tipo}`);
}

async function contarPendientes(): Promise<number> {
  const [fila] = await getDb()
    .select({ total: count() })
    .from(correosSalientes)
    .where(eq(correosSalientes.estado, 'pendiente'));
  return Number(fila?.total ?? 0);
}

function condicionPorInscripcion(
  inscripcionId: string,
  radicado?: string | null,
): SQL {
  const condiciones: SQL[] = [
    sql`${correosSalientes.payload}->>'inscripcionId' = ${inscripcionId}`,
  ];
  if (radicado) {
    condiciones.push(sql`${correosSalientes.payload}->>'radicado' = ${radicado}`);
  }
  return condiciones.length === 1 ? condiciones[0] : (or(...condiciones) as SQL);
}

export interface CorreoInscripcionResumen {
  id: string;
  estado: 'pendiente' | 'enviado' | 'error';
  destinatario: string;
  intentos: number;
  error: string | null;
  creadoEn: Date;
  enviadoEn: Date | null;
}

/** Último correo (encolado/enviado/error) asociado a una inscripción. */
export async function obtenerUltimoCorreoInscripcion(
  inscripcionId: string,
  radicado?: string | null,
): Promise<CorreoInscripcionResumen | null> {
  const [fila] = await getDb()
    .select({
      id: correosSalientes.id,
      estado: correosSalientes.estado,
      destinatario: correosSalientes.destinatario,
      intentos: correosSalientes.intentos,
      error: correosSalientes.error,
      creadoEn: correosSalientes.creadoEn,
      enviadoEn: correosSalientes.enviadoEn,
    })
    .from(correosSalientes)
    .where(condicionPorInscripcion(inscripcionId, radicado))
    .orderBy(desc(correosSalientes.creadoEn))
    .limit(1);

  return fila ?? null;
}

/**
 * Encola (o re-encola) el correo de confirmación de una inscripción.
 * Evita duplicados si ya existe un correo pendiente para la misma inscripción.
 */
export async function encolarCorreoInscripcion(
  inscripcionId: string,
  radicado: string,
  destinatario: string,
): Promise<{ ok: boolean; message?: string }> {
  const ultimo = await obtenerUltimoCorreoInscripcion(inscripcionId, radicado);
  if (ultimo?.estado === 'pendiente') {
    return {
      ok: false,
      message: 'Ya existe un correo pendiente en cola para esta inscripción.',
    };
  }

  await getDb().insert(correosSalientes).values({
    tipo: TIPO_CORREO_INSCRIPCION,
    destinatario,
    payload: { inscripcionId, radicado },
  });

  return { ok: true };
}

export async function procesarCorreosPendientes(opciones?: {
  limite?: number;
}): Promise<ResumenCorreos> {
  const limite = Math.min(Math.max(opciones?.limite ?? 20, 1), 100);
  const db = getDb();
  const configurado = resendConfigurado();
  const pendientes = await contarPendientes();

  if (!configurado) {
    return { configurado: false, pendientes, procesados: 0, enviados: 0, fallidos: 0 };
  }

  let procesados = 0;
  let enviados = 0;
  let fallidos = 0;

  for (let i = 0; i < limite; i += 1) {
    // Se compara con now() de Postgres para evitar desfases de reloj con la app.
    const [candidato] = await db
      .select({ id: correosSalientes.id })
      .from(correosSalientes)
      .where(
        and(
          eq(correosSalientes.estado, 'pendiente'),
          sql`${correosSalientes.proximoIntentoEn} <= now()`,
        ),
      )
      .orderBy(asc(correosSalientes.creadoEn))
      .limit(1);

    if (!candidato) break;

    // Reclamo atómico: evita que dos ejecuciones envíen el mismo correo.
    const [correo] = await db
      .update(correosSalientes)
      .set({
        intentos: sql`${correosSalientes.intentos} + 1`,
        proximoIntentoEn: new Date(Date.now() + RECLAMO_MS),
      })
      .where(
        and(
          eq(correosSalientes.id, candidato.id),
          eq(correosSalientes.estado, 'pendiente'),
        ),
      )
      .returning();

    if (!correo) continue;
    procesados += 1;

    try {
      const contenido = await armarCorreo(correo.tipo, correo.payload);
      const resultado = await enviarCorreo({
        to: correo.destinatario,
        subject: contenido.subject,
        html: contenido.html,
        text: contenido.text,
      });

      if (!resultado.ok) {
        throw new Error(resultado.error || 'Resend no confirmó el envío');
      }

      await db
        .update(correosSalientes)
        .set({
          estado: 'enviado',
          proveedorId: resultado.id ?? null,
          enviadoEn: new Date(),
          error: null,
        })
        .where(eq(correosSalientes.id, correo.id));
      enviados += 1;
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : 'Error desconocido';
      const agotado = correo.intentos >= MAX_INTENTOS;
      const backoffMs = Math.min(60, 2 ** Math.min(correo.intentos, 6)) * 60 * 1000;

      await db
        .update(correosSalientes)
        .set({
          estado: agotado ? 'error' : 'pendiente',
          error: mensaje.slice(0, 1000),
          proximoIntentoEn: new Date(Date.now() + backoffMs),
        })
        .where(eq(correosSalientes.id, correo.id));
      fallidos += 1;
    }
  }

  return {
    configurado: true,
    pendientes: await contarPendientes(),
    procesados,
    enviados,
    fallidos,
  };
}
