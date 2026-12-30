/**
 * Consultas del panel de admisiones (solo servidor).
 * Todas las consultas usan Drizzle con parámetros (sin SQL concatenado) y los
 * filtros se validan contra listas blancas antes de llegar a la base de datos.
 */

import { and, asc, count, desc, eq, ilike, or, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { getDb } from '@/lib/db';
import { inscripciones, programas, usuarios } from '@/lib/db/schema';
import { obtenerMunicipiosPorIds } from '@/lib/oferta/queries';
import type { NivelPrograma } from '@/lib/oferta/normalize';
import {
  ESTADOS_INSCRIPCION,
  type EstadoInscripcion,
} from './estados';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const NIVELES: NivelPrograma[] = ['pregrado', 'posgrado', 'educacion_continua'];

export interface FiltrosLista {
  q: string;
  estado: EstadoInscripcion | '';
  programaId: number | null;
  nivel: NivelPrograma | '';
  homologacion: 'si' | 'no' | '';
  page: number;
}

/** Convierte searchParams a filtros validados (lista blanca). */
export function parsearFiltros(
  params: Record<string, string | string[] | undefined>,
): FiltrosLista {
  const get = (clave: string) =>
    typeof params[clave] === 'string' ? (params[clave] as string) : '';

  const q = get('q').trim().slice(0, 100);
  const estadoRaw = get('estado');
  const estado = (ESTADOS_INSCRIPCION as readonly string[]).includes(estadoRaw)
    ? (estadoRaw as EstadoInscripcion)
    : '';
  const programaNum = Number.parseInt(get('programaId'), 10);
  const programaId =
    Number.isInteger(programaNum) && programaNum > 0 ? programaNum : null;
  const nivelRaw = get('nivel');
  const nivel = (NIVELES as string[]).includes(nivelRaw)
    ? (nivelRaw as NivelPrograma)
    : '';
  const homologacionRaw = get('homologacion');
  const homologacion =
    homologacionRaw === 'si' || homologacionRaw === 'no' ? homologacionRaw : '';
  const pageNum = Number.parseInt(get('page'), 10);
  const page = Number.isInteger(pageNum) && pageNum > 0 ? Math.min(pageNum, 10_000) : 1;

  return { q, estado, programaId, nivel, homologacion, page };
}

/** Escapa comodines de LIKE/ILIKE para que la búsqueda sea literal. */
function patronBusqueda(q: string): string {
  return `%${q.replace(/[\\%_]/g, '\\$&')}%`;
}

export interface InscripcionListItem {
  id: string;
  numeroRadicado: string | null;
  primerNombre: string;
  segundoNombre: string | null;
  primerApellido: string;
  segundoApellido: string | null;
  correo: string;
  programaId: number | null;
  programaTitulo: string | null;
  programaNivel: string | null;
  modalidad: string | null;
  estado: EstadoInscripcion;
  requiereHomologacion: boolean;
  creadaEn: Date;
  actualizadaEn: Date;
  revisadoEn: Date | null;
}

export interface ResultadoLista {
  items: InscripcionListItem[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  stats: {
    total: number;
    homologacion: number;
    porEstado: Record<EstadoInscripcion, number>;
  };
  programasFiltro: Array<{ id: number; titulo: string; nivel: string }>;
}

export async function listarInscripciones(
  filtros: FiltrosLista,
  opciones?: { perPage?: number },
): Promise<ResultadoLista> {
  const db = getDb();
  const perPage = Math.min(Math.max(opciones?.perPage ?? 15, 1), 100);

  const condiciones: SQL[] = [];
  if (filtros.q) {
    const patron = patronBusqueda(filtros.q);
    const busqueda = or(
      ilike(inscripciones.numeroRadicado, patron),
      ilike(inscripciones.correo, patron),
      ilike(inscripciones.numeroDocumento, patron),
      ilike(inscripciones.primerNombre, patron),
      ilike(inscripciones.segundoNombre, patron),
      ilike(inscripciones.primerApellido, patron),
      ilike(inscripciones.segundoApellido, patron),
    );
    if (busqueda) condiciones.push(busqueda);
  }
  if (filtros.estado) condiciones.push(eq(inscripciones.estado, filtros.estado));
  if (filtros.programaId !== null) {
    condiciones.push(eq(inscripciones.programaId, filtros.programaId));
  }
  if (filtros.nivel) condiciones.push(eq(inscripciones.programaNivel, filtros.nivel));
  if (filtros.homologacion) {
    condiciones.push(eq(inscripciones.requiereHomologacion, filtros.homologacion === 'si'));
  }
  const where = condiciones.length > 0 ? and(...condiciones) : undefined;

  const [totalRow] = await db
    .select({ total: count() })
    .from(inscripciones)
    .where(where);
  const total = Number(totalRow?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(filtros.page, totalPages);
  const offset = (page - 1) * perPage;

  const items = await db
    .select({
      id: inscripciones.id,
      numeroRadicado: inscripciones.numeroRadicado,
      primerNombre: inscripciones.primerNombre,
      segundoNombre: inscripciones.segundoNombre,
      primerApellido: inscripciones.primerApellido,
      segundoApellido: inscripciones.segundoApellido,
      correo: inscripciones.correo,
      programaId: inscripciones.programaId,
      programaTitulo: inscripciones.programaTitulo,
      programaNivel: inscripciones.programaNivel,
      modalidad: inscripciones.modalidad,
      estado: inscripciones.estado,
      requiereHomologacion: inscripciones.requiereHomologacion,
      creadaEn: inscripciones.creadaEn,
      actualizadaEn: inscripciones.actualizadaEn,
      revisadoEn: inscripciones.revisadoEn,
    })
    .from(inscripciones)
    .where(where)
    .orderBy(desc(inscripciones.creadaEn))
    .limit(perPage)
    .offset(offset);

  const [conteos, homologacionRow, programasFiltro] = await Promise.all([
    db
      .select({ estado: inscripciones.estado, total: count() })
      .from(inscripciones)
      .groupBy(inscripciones.estado),
    db
      .select({ total: count() })
      .from(inscripciones)
      .where(eq(inscripciones.requiereHomologacion, true)),
    db
      .select({ id: programas.id, titulo: programas.titulo, nivel: programas.nivel })
      .from(programas)
      .orderBy(asc(programas.nivel), asc(programas.titulo)),
  ]);

  const porEstado = Object.fromEntries(
    ESTADOS_INSCRIPCION.map((estado) => [estado, 0]),
  ) as Record<EstadoInscripcion, number>;
  let totalGeneral = 0;
  for (const fila of conteos) {
    const n = Number(fila.total);
    totalGeneral += n;
    if (fila.estado in porEstado) porEstado[fila.estado] = n;
  }

  return {
    items: items as InscripcionListItem[],
    total,
    page,
    perPage,
    totalPages,
    stats: {
      total: totalGeneral,
      homologacion: Number(homologacionRow[0]?.total ?? 0),
      porEstado,
    },
    programasFiltro,
  };
}

export interface InscripcionDetalle {
  id: string;
  numeroRadicado: string | null;
  estado: EstadoInscripcion;
  programaId: number | null;
  modalidad: string | null;
  programaTitulo: string | null;
  programaNivel: string | null;
  programaFacultad: string | null;
  programaDuracion: string | null;
  programaCreditos: number | null;
  programaCodigoCu: string | null;
  programaCodigoSnies: string | null;
  tipoDocumento: string;
  numeroDocumento: string;
  fechaExpedicionDocumento: string | null;
  municipioExpedicionId: number | null;
  primerNombre: string;
  segundoNombre: string | null;
  primerApellido: string;
  segundoApellido: string | null;
  fechaNacimiento: string;
  municipioNacimientoId: number | null;
  sexoBiologico: string;
  genero: string;
  direccionResidencia: string;
  municipioResidenciaId: number | null;
  celularPrincipal: string;
  celularAdicional: string;
  parentescoContacto: string;
  correo: string;
  requiereHomologacion: boolean;
  consentimientoAceptadoEn: Date | null;
  observacionesRevision: string | null;
  revisadoEn: Date | null;
  revisadoPorId: string | null;
  revisorNombre: string | null;
  revisorCorreo: string | null;
  creadaEn: Date;
  actualizadaEn: Date;
  municipios: Map<number, string>;
}

const revisor = alias(usuarios, 'revisor');

export async function obtenerDetalleInscripcion(
  id: string,
): Promise<InscripcionDetalle | null> {
  if (!UUID_REGEX.test(id)) return null;

  const filas = await getDb()
    .select({
      id: inscripciones.id,
      numeroRadicado: inscripciones.numeroRadicado,
      estado: inscripciones.estado,
      programaId: inscripciones.programaId,
      modalidad: inscripciones.modalidad,
      programaTitulo: inscripciones.programaTitulo,
      programaNivel: inscripciones.programaNivel,
      programaFacultad: programas.facultad,
      programaDuracion: programas.duracion,
      programaCreditos: programas.creditos,
      programaCodigoCu: programas.codigoCu,
      programaCodigoSnies: programas.codigoSnies,
      tipoDocumento: inscripciones.tipoDocumento,
      numeroDocumento: inscripciones.numeroDocumento,
      fechaExpedicionDocumento: inscripciones.fechaExpedicionDocumento,
      municipioExpedicionId: inscripciones.municipioExpedicionId,
      primerNombre: inscripciones.primerNombre,
      segundoNombre: inscripciones.segundoNombre,
      primerApellido: inscripciones.primerApellido,
      segundoApellido: inscripciones.segundoApellido,
      fechaNacimiento: inscripciones.fechaNacimiento,
      municipioNacimientoId: inscripciones.municipioNacimientoId,
      sexoBiologico: inscripciones.sexoBiologico,
      genero: inscripciones.genero,
      direccionResidencia: inscripciones.direccionResidencia,
      municipioResidenciaId: inscripciones.municipioResidenciaId,
      celularPrincipal: inscripciones.celularPrincipal,
      celularAdicional: inscripciones.celularAdicional,
      parentescoContacto: inscripciones.parentescoContacto,
      correo: inscripciones.correo,
      requiereHomologacion: inscripciones.requiereHomologacion,
      consentimientoAceptadoEn: inscripciones.consentimientoAceptadoEn,
      observacionesRevision: inscripciones.observacionesRevision,
      revisadoEn: inscripciones.revisadoEn,
      revisadoPorId: inscripciones.revisadoPor,
      revisorNombre: revisor.nombres,
      revisorApellido: revisor.apellidos,
      revisorCorreo: revisor.correo,
      creadaEn: inscripciones.creadaEn,
      actualizadaEn: inscripciones.actualizadaEn,
    })
    .from(inscripciones)
    .leftJoin(programas, eq(inscripciones.programaId, programas.id))
    .leftJoin(revisor, eq(inscripciones.revisadoPor, revisor.id))
    .where(eq(inscripciones.id, id))
    .limit(1);

  const fila = filas[0];
  if (!fila) return null;

  const idsMunicipios = [
    fila.municipioNacimientoId,
    fila.municipioExpedicionId,
    fila.municipioResidenciaId,
  ].filter((valor): valor is number => typeof valor === 'number');
  const municipios = await obtenerMunicipiosPorIds([...new Set(idsMunicipios)]);

  const revisadoPor = fila.revisorNombre
    ? `${fila.revisorNombre} ${fila.revisorApellido ?? ''}`.trim()
    : null;

  return {
    ...fila,
    estado: fila.estado as EstadoInscripcion,
    revisorNombre: revisadoPor,
    municipios,
  };
}
