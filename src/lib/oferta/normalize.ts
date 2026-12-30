/**
 * Normaliza las carreras de la API a filas de `programas` + modalidades y
 * calcula hashes de contenido para detectar cambios reales de forma idempotente.
 */

import { createHash } from 'node:crypto';
import type { CarreraApi, RespuestaProgramasApi } from './validation';

export const NIVELES_PROGRAMA = ['pregrado', 'posgrado', 'educacion_continua'] as const;
export type NivelPrograma = (typeof NIVELES_PROGRAMA)[number];

export interface ProgramaNormalizado {
  idExterno: string;
  codigoCu: string;
  codigoSnies: string | null;
  titulo: string;
  nivel: NivelPrograma;
  tipo: string;
  facultad: string;
  modalidadPrincipal: string;
  modalidades: string[];
  duracion: string;
  semestres: number | null;
  creditos: number | null;
  sede: string;
  municipio: string;
  departamento: string;
  resolucion: string | null;
  fechaResolucion: string | null;
  costoMatricula: string | null;
  estadoSnies: string | null;
  activoApi: boolean;
  descripcion: string | null;
  imagen: string | null;
  imagenR: string | null;
  videoUrl: string | null;
  nota: string | null;
  apiActualizadoEn: Date | null;
  contenidoHash: string;
}

export interface OfertaNormalizada {
  programas: ProgramaNormalizado[];
  hashPayload: string;
  version: string;
  generadoEn: Date;
}

function sha256(texto: string): string {
  return createHash('sha256').update(texto).digest('hex');
}

function limpiarNivel(valor: string): NivelPrograma {
  const normalizado = valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
  if (normalizado.includes('pregrado')) return 'pregrado';
  if (normalizado.includes('posgrado')) return 'posgrado';
  if (normalizado.includes('continua')) return 'educacion_continua';
  throw new Error(`Nivel de programa no reconocido: "${valor}"`);
}

function parseSemestres(duracion: string): number | null {
  const match = duracion.match(/(\d+)\s*semestres?/i);
  if (!match) return null;
  const valor = Number.parseInt(match[1], 10);
  return Number.isInteger(valor) && valor > 0 ? valor : null;
}

function modalidadesNormalizadas(carrera: CarreraApi): {
  principal: string;
  modalidades: string[];
} {
  const porClave = new Map<string, string>();
  for (const modalidad of [carrera.modalidad, ...carrera.modalidades]) {
    const limpia = modalidad.trim();
    if (!limpia) continue;
    const clave = limpia.toLowerCase();
    if (!porClave.has(clave)) porClave.set(clave, limpia);
  }
  return { principal: carrera.modalidad.trim(), modalidades: [...porClave.values()] };
}

function normalizarCarrera(carrera: CarreraApi): ProgramaNormalizado {
  const { principal, modalidades } = modalidadesNormalizadas(carrera);
  const contenido = {
    idExterno: carrera._id.trim(),
    codigoCu: carrera.codigoCu.trim(),
    codigoSnies: carrera.codigoSnies,
    titulo: carrera.titulo.trim(),
    nivel: limpiarNivel(carrera.nivel),
    tipo: carrera.tipo.trim(),
    facultad: carrera.facultad.trim(),
    modalidadPrincipal: principal,
    modalidades,
    duracion: carrera.duracion.trim(),
    semestres: parseSemestres(carrera.duracion),
    creditos: carrera.creditos ?? null,
    sede: carrera.sede.trim(),
    municipio: carrera.municipio.trim(),
    departamento: carrera.departamento.trim(),
    resolucion: carrera.resolucion,
    fechaResolucion: carrera.fechaResolucion ?? null,
    costoMatricula:
      carrera.costoMatricula === null || carrera.costoMatricula === undefined
        ? null
        : carrera.costoMatricula.toFixed(2),
    estadoSnies: carrera.estadoSnies,
    activoApi: carrera.activo,
    descripcion: carrera.descripcion?.trim() || null,
    imagen: carrera.imagen?.trim() || null,
    imagenR: carrera.imagenR?.trim() || null,
    videoUrl: carrera.videoUrl?.trim() || null,
    nota: carrera.nota?.trim() || null,
  };

  const apiActualizadoEn = carrera.updatedAt ? new Date(carrera.updatedAt) : null;
  return {
    ...contenido,
    apiActualizadoEn:
      apiActualizadoEn && !Number.isNaN(apiActualizadoEn.getTime()) ? apiActualizadoEn : null,
    contenidoHash: sha256(JSON.stringify(contenido)),
    // active se compara aparte para no falsear el hash del contenido
  } as ProgramaNormalizado;
}

export function normalizarOferta(payload: RespuestaProgramasApi): OfertaNormalizada {
  if (payload.cantidad !== payload.carreras.length) {
    throw new Error(
      `La API declaró ${payload.cantidad} carreras pero envió ${payload.carreras.length}`,
    );
  }

  const programas = payload.carreras.map(normalizarCarrera);

  // Claves naturales únicas: si la API trae duplicados se aborta antes de escribir.
  const porCodigo = new Set<string>();
  const porIdExterno = new Set<string>();
  for (const programa of programas) {
    if (porCodigo.has(programa.codigoCu)) {
      throw new Error(`Código CU duplicado en la API: ${programa.codigoCu}`);
    }
    if (porIdExterno.has(programa.idExterno)) {
      throw new Error(`idExterno duplicado en la API: ${programa.idExterno}`);
    }
    porCodigo.add(programa.codigoCu);
    porIdExterno.add(programa.idExterno);
  }

  const hashPayload = sha256(
    JSON.stringify(
      [...programas]
        .sort((a, b) => a.codigoCu.localeCompare(b.codigoCu))
        .map((p) => ({
          codigoCu: p.codigoCu,
          contenidoHash: p.contenidoHash,
          activoApi: p.activoApi,
        })),
    ),
  );

  const generadoEn = new Date(payload.generadoEn);
  if (Number.isNaN(generadoEn.getTime())) {
    throw new Error('La API no envió una fecha generadoEn válida');
  }

  return { programas, hashPayload, version: payload.version, generadoEn };
}
