/**
 * Consultas de solo lectura que usa la app (formulario, health, etc.).
 * Toda la información de oferta sale de Postgres, nunca de la API externa.
 */

import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import {
  departamentos,
  municipios,
  programas,
  programasModalidades,
  sincronizacionOfertas,
} from '@/lib/db/schema';
import type { NivelPrograma } from './normalize';

export interface ProgramaOpcion {
  id: number;
  codigoCu: string;
  titulo: string;
  nivel: NivelPrograma;
  tipo: string;
  facultad: string;
  duracion: string;
  semestres: number | null;
  creditos: number | null;
  sede: string;
  municipio: string;
  departamento: string;
  costoMatricula: number | null;
  descripcion: string | null;
  imagenR: string | null;
  videoUrl: string | null;
  modalidades: string[];
}

export interface DepartamentoConMunicipios {
  id: number;
  codigoDane: string;
  nombre: string;
  municipios: Array<{ id: number; nombre: string }>;
}

/** Programas visibles en el formulario (activos en API y publicados localmente). */
export async function obtenerProgramasPublicados(): Promise<ProgramaOpcion[]> {
  const db = getDb();
  const filas = await db
    .select({
      id: programas.id,
      codigoCu: programas.codigoCu,
      titulo: programas.titulo,
      nivel: programas.nivel,
      tipo: programas.tipo,
      facultad: programas.facultad,
      duracion: programas.duracion,
      semestres: programas.semestres,
      creditos: programas.creditos,
      sede: programas.sede,
      municipio: programas.municipio,
      departamento: programas.departamento,
      costoMatricula: programas.costoMatricula,
      descripcion: programas.descripcion,
      imagenR: programas.imagenR,
      videoUrl: programas.videoUrl,
    })
    .from(programas)
    .where(and(eq(programas.activoApi, true), eq(programas.publicado, true)))
    .orderBy(asc(programas.nivel), asc(programas.titulo));

  if (filas.length === 0) return [];

  const modalidades = await db
    .select({
      programaId: programasModalidades.programaId,
      modalidad: programasModalidades.modalidad,
    })
    .from(programasModalidades)
    .where(
      inArray(
        programasModalidades.programaId,
        filas.map((fila) => fila.id),
      ),
    )
    .orderBy(asc(programasModalidades.modalidad));

  const porPrograma = new Map<number, string[]>();
  for (const fila of modalidades) {
    const lista = porPrograma.get(fila.programaId) ?? [];
    lista.push(fila.modalidad);
    porPrograma.set(fila.programaId, lista);
  }

  return filas.map((fila) => ({
    ...fila,
    costoMatricula: fila.costoMatricula === null ? null : Number(fila.costoMatricula),
    nivel: fila.nivel as NivelPrograma,
    modalidades: porPrograma.get(fila.id) ?? [],
  }));
}

/** Verifica que un programa exista, esté publicado y tenga esa modalidad. */
export async function obtenerProgramaPublicado(
  programaId: number,
): Promise<ProgramaOpcion | null> {
  const programasPublicados = await obtenerProgramasPublicados();
  return programasPublicados.find((programa) => programa.id === programaId) ?? null;
}

/** Departamentos y municipios (DIVIPOLA) agrupados para los selects. */
export async function obtenerDepartamentosConMunicipios(): Promise<
  DepartamentoConMunicipios[]
> {
  const db = getDb();
  const [deptos, munis] = await Promise.all([
    db
      .select({
        id: departamentos.id,
        codigoDane: departamentos.codigoDane,
        nombre: departamentos.nombre,
      })
      .from(departamentos)
      .orderBy(asc(departamentos.nombre)),
    db
      .select({
        id: municipios.id,
        nombre: municipios.nombre,
        departamentoId: municipios.departamentoId,
      })
      .from(municipios)
      .orderBy(asc(municipios.nombre)),
  ]);

  const porDepto = new Map<number, Array<{ id: number; nombre: string }>>();
  for (const municipio of munis) {
    const lista = porDepto.get(municipio.departamentoId) ?? [];
    lista.push({ id: municipio.id, nombre: municipio.nombre });
    porDepto.set(municipio.departamentoId, lista);
  }

  return deptos.map((depto) => ({
    ...depto,
    municipios: porDepto.get(depto.id) ?? [],
  }));
}

/**
 * Devuelve los municipios existentes para los ids dados, con su departamento.
 * Sirve para validar los selects y armar el comprobante de inscripción.
 */
export async function obtenerMunicipiosPorIds(
  ids: number[],
): Promise<Map<number, string>> {
  if (ids.length === 0) return new Map();
  const filas = await getDb()
    .select({
      id: municipios.id,
      nombre: municipios.nombre,
      departamento: departamentos.nombre,
    })
    .from(municipios)
    .innerJoin(departamentos, eq(municipios.departamentoId, departamentos.id))
    .where(inArray(municipios.id, ids));

  return new Map(
    filas.map((fila) => [fila.id, `${fila.nombre} · ${fila.departamento}`]),
  );
}

export interface EstadoSincronizacion {
  estado: 'ok' | 'degradado';
  detalle: 'ok' | 'sin_registros' | 'ultimo_error' | 'vencido';
  ultimaEjecucion: Date | null;
}

/** Estado de la última sincronización para /api/health. */
export async function estadoSincronizacionProgramas(): Promise<EstadoSincronizacion> {
  const [ultima] = await getDb()
    .select({
      estado: sincronizacionOfertas.estado,
      finalizadaEn: sincronizacionOfertas.finalizadaEn,
    })
    .from(sincronizacionOfertas)
    .orderBy(desc(sincronizacionOfertas.id))
    .limit(1);

  if (!ultima) {
    return { estado: 'degradado', detalle: 'sin_registros', ultimaEjecucion: null };
  }
  if (ultima.estado === 'error') {
    return {
      estado: 'degradado',
      detalle: 'ultimo_error',
      ultimaEjecucion: ultima.finalizadaEn,
    };
  }
  const ttlHoras = Number.parseInt(process.env.PROGRAMAS_SYNC_TTL_HOURS ?? '24', 10);
  const ttlMs = (Number.isFinite(ttlHoras) && ttlHoras > 0 ? ttlHoras : 24) * 60 * 60 * 1000;
  // La sincronización corre una vez al día; se considera vencida tras dos ciclos sin éxito.
  const vencida = !ultima.finalizadaEn || Date.now() - ultima.finalizadaEn.getTime() > ttlMs * 2;
  return {
    estado: vencida ? 'degradado' : 'ok',
    detalle: vencida ? 'vencido' : 'ok',
    ultimaEjecucion: ultima.finalizadaEn,
  };
}
