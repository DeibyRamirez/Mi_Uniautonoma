/** Etiquetas y estilos de estados de inscripción (compartido cliente/servidor). */

export const ESTADOS_INSCRIPCION = [
  'borrador',
  'enviada',
  'en_revision',
  'aprobada',
  'rechazada',
] as const;

export type EstadoInscripcion = (typeof ESTADOS_INSCRIPCION)[number];

/** Estados que admisiones puede asignar manualmente. */
export const ESTADOS_REVISION = ['en_revision', 'aprobada', 'rechazada'] as const;
export type EstadoRevision = (typeof ESTADOS_REVISION)[number];

export const ESTADO_LABEL: Record<EstadoInscripcion, string> = {
  borrador: 'Borrador',
  enviada: 'Enviada',
  en_revision: 'En revisión',
  aprobada: 'Aprobada',
  rechazada: 'Rechazada',
};

export const ESTADO_PILL: Record<EstadoInscripcion, string> = {
  borrador: 'bg-app-bg text-muted',
  enviada: 'bg-peach text-brand-orange-dark',
  en_revision: 'bg-lavender-strong text-brand-purple',
  aprobada: 'bg-success-bg text-success-text',
  rechazada: 'bg-red-50 text-red-700',
};
