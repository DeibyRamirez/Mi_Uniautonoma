/**
 * Validación (Zod) del formulario público de inscripción de aspirantes,
 * alineada con los campos de la sección de admisiones (ARIA).
 * Se usa únicamente en servidor; el formulario también apoya con HTML5.
 */

import { z } from 'zod';

export const TIPOS_DOCUMENTO = [
  'Cédula de Ciudadanía',
  'Tarjeta de Identidad',
  'Registro Civil',
  'Pasaporte',
  'Cédula de Extranjería',
] as const;

export const SEXOS_BIOLOGICOS = [
  { value: 'femenino', label: 'Femenino' },
  { value: 'masculino', label: 'Masculino' },
] as const;
export const SEXO_VALORES = ['femenino', 'masculino'] as const;

export const GENEROS = ['Masculino', 'Femenino', 'No binario', 'Otro'] as const;

export const PARENTESCOS = [
  'Madre',
  'Padre',
  'Hermano/a',
  'Cónyuge',
  'Compañero/a permanente',
  'Abuelo/a',
  'Tío/a',
  'Amigo/a',
  'Otro',
] as const;

const HOY_ISO = new Date().toISOString().slice(0, 10);

function esFechaValida(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  if (Number.isNaN(fecha.getTime())) return false;
  return fecha.toISOString().slice(0, 10) === valor;
}

function texto(label: string, max: number) {
  return z
    .string()
    .trim()
    .min(1, `${label} es obligatorio`)
    .max(max, `${label} no puede superar ${max} caracteres`)
    .refine((value) => !/[<>]/.test(value), {
      message: `${label} contiene caracteres no permitidos`,
    });
}

function nombre(label: string, max: number) {
  return texto(label, max).regex(
    /^[\p{L}\p{M}' .-]+$/u,
    `${label} solo admite letras, espacios, tildes, apóstrofes o guiones`,
  );
}

function nombreOpcional(label: string, max: number) {
  return z
    .string()
    .trim()
    .max(max, `${label} no puede superar ${max} caracteres`)
    .regex(
      /^[\p{L}\p{M}' .-]*$/u,
      `${label} solo admite letras, espacios, tildes, apóstrofes o guiones`,
    )
    .optional()
    .transform((value) => (value ? value : null));
}

function telefono(label: string) {
  return z
    .string()
    .trim()
    .min(7, `${label} es obligatorio`)
    .max(32, `${label} no puede superar 32 caracteres`)
    .regex(/^[0-9+()\s.-]+$/, `${label} solo admite números y símbolos de teléfono`)
    .refine(
      (value) => value.replace(/\D/g, '').length >= 7,
      `${label} debe contener al menos 7 dígitos`,
    );
}

const fechaNacimiento = z
  .string()
  .refine(esFechaValida, 'Selecciona una fecha de nacimiento válida')
  .refine((value) => value >= '1900-01-01', 'La fecha de nacimiento no es válida')
  .refine((value) => value <= HOY_ISO, 'La fecha de nacimiento no puede ser futura');

const fechaExpedicionDocumento = z
  .string()
  .refine(esFechaValida, 'Selecciona una fecha de expedición válida')
  .refine((value) => value <= HOY_ISO, 'La fecha de expedición no puede ser futura');

const municipioId = z.coerce
  .number({ error: 'Selecciona un municipio' })
  .int('Selecciona un municipio válido')
  .positive('Selecciona un municipio válido');

export const inscripcionSchema = z
  .object({
    programaId: z.coerce
      .number({ error: 'Selecciona un programa académico' })
      .int('Selecciona un programa académico válido')
      .positive('Selecciona un programa académico válido'),
    modalidad: z.string().trim().min(1, 'Selecciona una modalidad').max(40),

    numeroDocumento: z
      .string()
      .trim()
      .min(4, 'El documento de identidad es obligatorio')
      .max(32, 'El documento de identidad no puede superar 32 caracteres')
      .regex(
        /^[A-Za-z0-9-]+$/,
        'El documento de identidad solo admite letras, números y guiones',
      ),
    tipoDocumento: z.enum(TIPOS_DOCUMENTO, { error: 'Selecciona el tipo de documento' }),
    fechaExpedicionDocumento,
    municipioExpedicionId: municipioId,
    sexoBiologico: z.enum(SEXO_VALORES, { error: 'Selecciona el sexo biológico' }),
    genero: z.enum(GENEROS, { error: 'Selecciona el género' }),
    primerNombre: nombre('El primer nombre', 80),
    segundoNombre: nombreOpcional('El segundo nombre', 80),
    primerApellido: nombre('El primer apellido', 80),
    segundoApellido: nombreOpcional('El segundo apellido', 80),
    fechaNacimiento,
    municipioNacimientoId: municipioId,

    direccionResidencia: texto('La dirección de residencia actual', 200),
    municipioResidenciaId: municipioId,
    celularPrincipal: telefono('El celular (Colombia)'),
    celularAdicional: telefono('El celular adicional'),
    parentescoContacto: z.enum(PARENTESCOS, {
      error: 'Selecciona el parentesco del contacto adicional',
    }),
    correo: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, 'El correo es demasiado largo')
      .email('Ingresa un correo electrónico válido'),
    correoConfirmacion: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, 'El correo es demasiado largo')
      .email('Ingresa nuevamente un correo electrónico válido'),

    requiereHomologacion: z.boolean(),
    consentimiento: z.boolean().refine((value) => value === true, {
      message:
        'Debes autorizar el tratamiento de tus datos y aceptar los términos y condiciones',
    }),
  })
  .superRefine((data, ctx) => {
    if (data.correo !== data.correoConfirmacion) {
      ctx.addIssue({
        code: 'custom',
        path: ['correoConfirmacion'],
        message: 'Los correos electrónicos no coinciden',
      });
    }
    if (data.fechaExpedicionDocumento < data.fechaNacimiento) {
      ctx.addIssue({
        code: 'custom',
        path: ['fechaExpedicionDocumento'],
        message: 'La fecha de expedición no puede ser anterior a la fecha de nacimiento',
      });
    }
  });

export type InscripcionInput = z.infer<typeof inscripcionSchema>;
