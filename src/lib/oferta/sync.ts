/**
 * Sincronización de la oferta académica: API externa → Neon Postgres.
 *
 * Patrón: polling programado + upsert idempotente (hash por carrera y hash del
 * payload). Los usuarios nunca consultan la API: leen de `programas`.
 */

import { desc, eq, inArray, sql } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import {
  programas,
  programasModalidades,
  sincronizacionOfertas,
} from '@/lib/db/schema';
import { normalizarOferta, type ProgramaNormalizado } from './normalize';
import { respuestaProgramasSchema } from './validation';

export const PROGRAMAS_API_URL_POR_DEFECTO =
  'https://api-programas-cuac.vercel.app/carreras';

/** Clave fija para pg_advisory_xact_lock: evita ejecuciones concurrentes. */
const SYNC_LOCK_KEY = 884217301;
const FETCH_TIMEOUT_MS = 10_000;

export type Disparo = 'cron' | 'manual' | 'cli';

export interface ResultadoSync {
  estado: 'ok' | 'sin_cambios';
  fuente: string;
  version: string;
  generadoEnApi: string;
  hashPayload: string;
  creados: number;
  actualizados: number;
  sinCambios: number;
  desactivados: number;
  duracionMs: number;
}

function construirValoresPrograma(item: ProgramaNormalizado, sincronizadoEn: Date) {
  return {
    idExterno: item.idExterno,
    codigoCu: item.codigoCu,
    codigoSnies: item.codigoSnies,
    titulo: item.titulo,
    nivel: item.nivel,
    tipo: item.tipo,
    facultad: item.facultad,
    modalidadPrincipal: item.modalidadPrincipal,
    duracion: item.duracion,
    semestres: item.semestres,
    creditos: item.creditos,
    sede: item.sede,
    municipio: item.municipio,
    departamento: item.departamento,
    resolucion: item.resolucion,
    fechaResolucion: item.fechaResolucion,
    costoMatricula: item.costoMatricula,
    estadoSnies: item.estadoSnies,
    activoApi: item.activoApi,
    descripcion: item.descripcion,
    imagen: item.imagen,
    imagenR: item.imagenR,
    videoUrl: item.videoUrl,
    nota: item.nota,
    apiActualizadoEn: item.apiActualizadoEn,
    contenidoHash: item.contenidoHash,
    sincronizadoEn,
  };
}

async function registrarError(
  fuente: string,
  disparadaPor: Disparo,
  iniciadaEn: Date,
  error: unknown,
  parcial?: { version?: string; generadoEn?: Date; hashPayload?: string },
): Promise<void> {
  try {
    const mensaje = error instanceof Error ? error.message : String(error);
    await getDb()
      .insert(sincronizacionOfertas)
      .values({
        fuente,
        version: parcial?.version ?? null,
        generadoEnApi: parcial?.generadoEn ?? null,
        hashPayload: parcial?.hashPayload ?? null,
        estado: 'error',
        error: mensaje.slice(0, 2000),
        disparadaPor,
        iniciadaEn,
        finalizadaEn: new Date(),
      });
  } catch (logError) {
    console.error('[Oferta] No se pudo registrar el error de sincronización:', logError);
  }
}

export async function sincronizarProgramas(opciones?: {
  disparadaPor?: Disparo;
  fetchImpl?: typeof fetch;
  url?: string;
}): Promise<ResultadoSync> {
  const disparadaPor = opciones?.disparadaPor ?? 'manual';
  const fuente = opciones?.url ?? process.env.PROGRAMAS_API_URL?.trim() ?? PROGRAMAS_API_URL_POR_DEFECTO;
  const fetchImpl = opciones?.fetchImpl ?? fetch;
  const iniciadaEn = new Date();
  let parcial: { version?: string; generadoEn?: Date; hashPayload?: string } | undefined;

  try {
    const respuesta = await fetchImpl(fuente, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'MiUniautonoma-PWA/1.0 (sincronizacion-oferta)',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!respuesta.ok) {
      throw new Error(`La API de programas respondió HTTP ${respuesta.status}`);
    }

    let jsonCrudo: unknown;
    try {
      jsonCrudo = await respuesta.json();
    } catch {
      throw new Error('La API de programas no devolvió JSON válido');
    }

    const parsing = respuestaProgramasSchema.safeParse(jsonCrudo);
    if (!parsing.success) {
      const primerProblema = parsing.error.issues[0];
      throw new Error(
        `Respuesta inválida de la API de programas: ${primerProblema?.path.join('.') || 'raíz'} — ${primerProblema?.message || 'error de esquema'}`,
      );
    }

    const oferta = normalizarOferta(parsing.data);
    parcial = {
      version: oferta.version,
      generadoEn: oferta.generadoEn,
      hashPayload: oferta.hashPayload,
    };

    const db = getDb();
    const resultado = await db.transaction(async (tx) => {
      await tx.execute(sqlLock());

      const [ultima] = await tx
        .select({ hashPayload: sincronizacionOfertas.hashPayload })
        .from(sincronizacionOfertas)
        .where(inArray(sincronizacionOfertas.estado, ['ok', 'sin_cambios']))
        .orderBy(desc(sincronizacionOfertas.id))
        .limit(1);

      if (ultima?.hashPayload === oferta.hashPayload) {
        await tx.insert(sincronizacionOfertas).values({
          fuente,
          version: oferta.version,
          generadoEnApi: oferta.generadoEn,
          hashPayload: oferta.hashPayload,
          estado: 'sin_cambios',
          sinCambios: oferta.programas.length,
          disparadaPor,
          iniciadaEn,
          finalizadaEn: new Date(),
        });
        return {
          estado: 'sin_cambios' as const,
          creados: 0,
          actualizados: 0,
          sinCambios: oferta.programas.length,
          desactivados: 0,
        };
      }

      const existentes = await tx
        .select({
          id: programas.id,
          idExterno: programas.idExterno,
          codigoCu: programas.codigoCu,
          contenidoHash: programas.contenidoHash,
          activoApi: programas.activoApi,
        })
        .from(programas);
      const porCodigoCu = new Map(existentes.map((p) => [p.codigoCu, p]));
      const vistos = new Set<string>();
      const ahora = new Date();

      let creados = 0;
      let actualizados = 0;
      let sinCambios = 0;
      let desactivados = 0;

      for (const item of oferta.programas) {
        vistos.add(item.codigoCu);
        const existente = porCodigoCu.get(item.codigoCu);

        if (!existente) {
          const [insertado] = await tx
            .insert(programas)
            .values(construirValoresPrograma(item, ahora))
            .returning({ id: programas.id });
          await tx.insert(programasModalidades).values(
            item.modalidades.map((modalidad) => ({
              programaId: insertado.id,
              modalidad,
            })),
          );
          creados += 1;
          continue;
        }

        const cambioContenido = existente.contenidoHash !== item.contenidoHash;
        const cambioIdentidad = existente.idExterno !== item.idExterno;
        const cambioEstado = existente.activoApi !== item.activoApi;

        if (!cambioContenido && !cambioIdentidad && !cambioEstado) {
          sinCambios += 1;
          continue;
        }

        await tx
          .update(programas)
          .set(construirValoresPrograma(item, ahora))
          .where(eqId(existente.id));

        if (cambioContenido) {
          await tx
            .delete(programasModalidades)
            .where(eqProgramaId(existente.id));
          await tx.insert(programasModalidades).values(
            item.modalidades.map((modalidad) => ({
              programaId: existente.id,
              modalidad,
            })),
          );
        }
        actualizados += 1;
      }

      for (const existente of existentes) {
        if (vistos.has(existente.codigoCu)) continue;
        if (!existente.activoApi) continue;
        await tx
          .update(programas)
          .set({ activoApi: false, sincronizadoEn: ahora })
          .where(eqId(existente.id));
        desactivados += 1;
      }

      await tx.insert(sincronizacionOfertas).values({
        fuente,
        version: oferta.version,
        generadoEnApi: oferta.generadoEn,
        hashPayload: oferta.hashPayload,
        estado: 'ok',
        creados,
        actualizados,
        sinCambios,
        desactivados,
        disparadaPor,
        iniciadaEn,
        finalizadaEn: new Date(),
      });

      return {
        estado: 'ok' as const,
        creados,
        actualizados,
        sinCambios,
        desactivados,
      };
    });

    return {
      ...resultado,
      fuente,
      version: oferta.version,
      generadoEnApi: oferta.generadoEn.toISOString(),
      hashPayload: oferta.hashPayload,
      duracionMs: Date.now() - iniciadaEn.getTime(),
    };
  } catch (error) {
    await registrarError(fuente, disparadaPor, iniciadaEn, error, parcial);
    throw error;
  }
}

// Helpers de Drizzle.
function eqId(id: number) {
  return eq(programas.id, id);
}

function eqProgramaId(id: number) {
  return eq(programasModalidades.programaId, id);
}

function sqlLock() {
  return sql`select pg_advisory_xact_lock(${SYNC_LOCK_KEY})`;
}
