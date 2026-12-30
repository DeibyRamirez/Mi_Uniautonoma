/**
 * Validación del contrato de la API de programas (respuesta cruda).
 * Se valida antes de normalizar y antes de tocar la base de datos.
 */

import { z } from 'zod';

const fechaIso = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida (esperado YYYY-MM-DD)')
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), 'Fecha inexistente');

const fechaHoraIso = z
  .string()
  .min(1)
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Fecha/hora ISO inválida');

export const carreraApiSchema = z.object({
  _id: z.string().trim().min(1).max(40),
  codigoCu: z.string().trim().min(1).max(20),
  codigoSnies: z
    .string()
    .trim()
    .max(20)
    .nullable()
    .optional()
    .transform((value) => (value ? value : null)),
  titulo: z.string().trim().min(1).max(200),
  nivel: z.string().trim().min(1).max(40),
  tipo: z.string().trim().min(1).max(60),
  facultad: z.string().trim().min(1).max(160),
  modalidad: z.string().trim().min(1).max(40),
  modalidades: z.array(z.string().trim().min(1).max(40)).min(1),
  duracion: z.string().trim().min(1).max(60),
  creditos: z.number().int().positive().nullable().optional(),
  sede: z.string().trim().min(1).max(80),
  municipio: z.string().trim().min(1).max(120),
  departamento: z.string().trim().min(1).max(120),
  resolucion: z
    .string()
    .trim()
    .max(40)
    .nullable()
    .optional()
    .transform((value) => (value ? value : null)),
  fechaResolucion: fechaIso.nullable().optional(),
  costoMatricula: z.number().nonnegative().nullable().optional(),
  activo: z.boolean(),
  estadoSnies: z
    .string()
    .trim()
    .max(40)
    .nullable()
    .optional()
    .transform((value) => (value ? value : null)),
  imagen: z.string().nullable().optional(),
  imagenR: z
    .string()
    .trim()
    .max(160)
    .nullable()
    .optional()
    .transform((value) => (value ? value : null)),
  descripcion: z.string().nullable().optional(),
  videoUrl: z.string().nullable().optional(),
  updatedAt: fechaHoraIso.optional(),
  nota: z.string().nullable().optional(),
});

export const respuestaProgramasSchema = z.object({
  success: z.literal(true),
  cantidad: z.number().int().nonnegative(),
  version: z.string().trim().min(1).max(40),
  institucion: z.string().optional(),
  generadoEn: fechaHoraIso,
  fuente: z.array(z.string()).optional(),
  carreras: z.array(carreraApiSchema).min(1),
});

export type CarreraApi = z.infer<typeof carreraApiSchema>;
export type RespuestaProgramasApi = z.infer<typeof respuestaProgramasSchema>;
