import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ClipboardCheck,
  ExternalLink,
  GraduationCap,
  Mail,
  MapPin,
  UserRound,
} from 'lucide-react';
import { requireAdmisiones } from '@/lib/auth';
import { obtenerDetalleInscripcion } from '@/lib/admision/admin';
import { CONFIG_INSCRIPCION } from '@/lib/admision/config';
import {
  ESTADO_LABEL,
  ESTADO_PILL,
} from '@/lib/admision/estados';
import { obtenerUltimoCorreoInscripcion } from '@/lib/email/outbox';
import { cn } from '@/lib/utils';
import ReenviarCorreoForm from './ReenviarCorreoForm';
import RevisionForm from './RevisionForm';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Detalle de inscripción',
  robots: { index: false, follow: false },
};

const FECHA_HORA = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Bogota',
});

const FECHA_DIA = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

const NIVEL_LABEL: Record<string, string> = {
  pregrado: 'Pregrado',
  posgrado: 'Posgrado',
  educacion_continua: 'Educación continua',
};

const CORREO_ESTADO_LABEL = {
  pendiente: 'Pendiente',
  enviado: 'Enviado',
  error: 'Error',
} as const;

const CORREO_ESTADO_PILL = {
  pendiente: 'bg-peach text-brand-orange-dark',
  enviado: 'bg-success-bg text-success-text',
  error: 'bg-red-50 text-red-700',
} as const;

function fechaHora(valor: Date | string | null): string {
  if (!valor) return '—';
  const fecha = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(fecha.getTime()) ? '—' : FECHA_HORA.format(fecha);
}

function fechaDia(valor: string | null): string {
  if (!valor) return '—';
  const fecha = new Date(`${valor}T00:00:00Z`);
  return Number.isNaN(fecha.getTime()) ? valor : FECHA_DIA.format(fecha);
}

function Dato({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line/70 py-2 text-[12px] last:border-b-0">
      <span className="shrink-0 text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{value || '—'}</span>
    </div>
  );
}

function CardHeader({
  icon: Icon,
  title,
}: {
  icon: typeof UserRound;
  title: string;
}) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="icon-tile h-8 w-8 rounded-[10px]">
        <Icon size={15} aria-hidden="true" />
      </span>
      <h2 className="text-[13.5px] font-bold text-ink">{title}</h2>
    </div>
  );
}

type PageProps = { params: Promise<{ id: string }> };

export default async function InscripcionDetallePage({ params }: PageProps) {
  await requireAdmisiones();
  const { id } = await params;
  const detalle = await obtenerDetalleInscripcion(id);
  if (!detalle) notFound();

  const ultimoCorreo = await obtenerUltimoCorreoInscripcion(
    detalle.id,
    detalle.numeroRadicado,
  );

  const municipio = (municipioId: number | null) =>
    municipioId ? (detalle.municipios.get(municipioId) ?? '—') : '—';

  const nombreCompleto = [
    detalle.primerNombre,
    detalle.segundoNombre,
    detalle.primerApellido,
    detalle.segundoApellido,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/admisiones"
            className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-brand-purple hover:underline"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Volver a inscripciones
          </Link>
          <h1 className="mt-2 text-[24px] font-bold leading-tight tracking-[-0.02em] text-ink">
            Inscripción{' '}
            <span className="text-brand-purple">
              {detalle.numeroRadicado ?? 'sin radicado'}
            </span>
          </h1>
          <p className="mt-0.5 text-[11px] text-muted">
            Registrada el {fechaHora(detalle.creadaEn)} · Actualizada el{' '}
            {fechaHora(detalle.actualizadaEn)}
          </p>
        </div>
        <span className={cn('pill text-[10px]', ESTADO_PILL[detalle.estado])}>
          {ESTADO_LABEL[detalle.estado]}
        </span>
      </div>

      <div className="grid gap-3 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          {/* Programa */}
          <section className="card rounded-[22px] p-4 sm:p-5">
            <CardHeader icon={GraduationCap} title="Programa académico" />
            {detalle.programaTitulo ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold leading-snug text-ink">
                      {detalle.programaTitulo}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-muted">
                      {detalle.programaFacultad ?? 'Facultad no registrada'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="pill pill-lavender text-[9.5px]">
                      {detalle.programaNivel
                        ? NIVEL_LABEL[detalle.programaNivel] ?? detalle.programaNivel
                        : '—'}
                    </span>
                    <span className="pill pill-peach text-[9.5px]">
                      {detalle.modalidad ?? '—'}
                    </span>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <Dato label="Duración" value={detalle.programaDuracion ?? '—'} />
                  <Dato
                    label="Créditos"
                    value={detalle.programaCreditos ? String(detalle.programaCreditos) : '—'}
                  />
                  <Dato label="Código CU" value={detalle.programaCodigoCu ?? '—'} />
                  <Dato label="Código SNIES" value={detalle.programaCodigoSnies ?? '—'} />
                </div>
              </>
            ) : (
              <p className="rounded-[14px] bg-app-bg p-3 text-[11.5px] leading-relaxed text-muted">
                Inscripción histórica sin programa académico asociado (registrada
                antes de habilitar el catálogo de programas).
              </p>
            )}
          </section>

          {/* Datos personales */}
          <section className="card rounded-[22px] p-4 sm:p-5">
            <CardHeader icon={UserRound} title="Datos personales" />
            <div className="grid gap-x-6 sm:grid-cols-2">
              <Dato label="Nombre completo" value={nombreCompleto} />
              <Dato
                label="Documento"
                value={`${detalle.tipoDocumento} ${detalle.numeroDocumento}`}
              />
              <Dato
                label="Expedición del documento"
                value={`${fechaDia(detalle.fechaExpedicionDocumento)} · ${municipio(
                  detalle.municipioExpedicionId,
                )}`}
              />
              <Dato
                label="Nacimiento"
                value={`${fechaDia(detalle.fechaNacimiento)} · ${municipio(
                  detalle.municipioNacimientoId,
                )}`}
              />
              <Dato
                label="Sexo biológico"
                value={detalle.sexoBiologico === 'femenino' ? 'Femenino' : 'Masculino'}
              />
              <Dato label="Género" value={detalle.genero} />
            </div>
          </section>

          {/* Residencia y contacto */}
          <section className="card rounded-[22px] p-4 sm:p-5">
            <CardHeader icon={MapPin} title="Residencia y contacto" />
            <div className="grid gap-x-6 sm:grid-cols-2">
              <Dato label="Correo electrónico" value={detalle.correo} />
              <Dato label="Celular (Colombia)" value={detalle.celularPrincipal} />
              <Dato
                label="Celular adicional"
                value={`${detalle.celularAdicional} · ${detalle.parentescoContacto}`}
              />
              <Dato
                label="Ciudad de residencia"
                value={municipio(detalle.municipioResidenciaId)}
              />
              <div className="sm:col-span-2">
                <Dato label="Dirección de residencia" value={detalle.direccionResidencia} />
              </div>
            </div>
          </section>

          {/* Autorización */}
          <section className="card rounded-[22px] p-4 sm:p-5">
            <CardHeader icon={ClipboardCheck} title="Homologación y autorización" />
            <div className="grid gap-x-6 sm:grid-cols-2">
              <Dato
                label="Proceso"
                value={
                  detalle.requiereHomologacion
                    ? 'Requiere proceso de homologación'
                    : 'Estudiante de proceso regular'
                }
              />
              <Dato
                label="Autorización de datos"
                value={
                  detalle.consentimientoAceptadoEn
                    ? `Aceptada el ${fechaHora(detalle.consentimientoAceptadoEn)}`
                    : 'Sin registro'
                }
              />
            </div>
          </section>
        </div>

        {/* Columna derecha: revisión y pago */}
        <aside className="space-y-3 lg:col-span-4">
          <section className="card rounded-[22px] p-4 sm:p-5">
            <h2 className="text-[13.5px] font-bold text-ink">Revisión de admisiones</h2>
            <p className="mt-0.5 text-[10.5px] leading-snug text-muted">
              Valida la información y actualiza el estado de la inscripción.
            </p>

            {(detalle.revisorNombre || detalle.revisadoEn) && (
              <div className="mt-3 rounded-[14px] bg-app-bg p-3 text-[11px] leading-relaxed text-muted">
                <p>
                  <strong className="font-semibold text-ink">Última revisión:</strong>{' '}
                  {fechaHora(detalle.revisadoEn)}
                </p>
                {detalle.revisorNombre ? (
                  <p>
                    <strong className="font-semibold text-ink">Revisó:</strong>{' '}
                    {detalle.revisorNombre}
                    {detalle.revisorCorreo ? ` · ${detalle.revisorCorreo}` : ''}
                  </p>
                ) : null}
              </div>
            )}

            <div className="mt-4">
              <RevisionForm
                id={detalle.id}
                estado={detalle.estado}
                observaciones={detalle.observacionesRevision}
              />
            </div>

            {detalle.observacionesRevision ? (
              <div className="mt-4 rounded-[14px] border border-line bg-white p-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Observaciones actuales
                </p>
                <p className="mt-1 whitespace-pre-line text-[11.5px] leading-relaxed text-ink">
                  {detalle.observacionesRevision}
                </p>
              </div>
            ) : null}
          </section>

          <section className="card rounded-[22px] p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2.5">
              <span className="icon-tile h-8 w-8 rounded-[10px]">
                <Mail size={15} aria-hidden="true" />
              </span>
              <h2 className="text-[13.5px] font-bold text-ink">Correo de confirmación</h2>
            </div>
            <p className="text-[10.5px] leading-relaxed text-muted">
              Se envía al correo registrado con todos los datos de la inscripción,
              el valor y la cuenta para el pago.
            </p>

            <div className="mt-3 rounded-[14px] bg-app-bg p-3 text-[11px] leading-relaxed text-muted">
              <div className="flex items-start justify-between gap-2">
                <span className="break-all font-semibold text-ink">
                  {detalle.correo}
                </span>
                {ultimoCorreo ? (
                  <span
                    className={cn(
                      'pill shrink-0 text-[9px]',
                      CORREO_ESTADO_PILL[ultimoCorreo.estado],
                    )}
                  >
                    {CORREO_ESTADO_LABEL[ultimoCorreo.estado]}
                  </span>
                ) : (
                  <span className="pill shrink-0 bg-white text-[9px] text-muted">
                    Sin encolar
                  </span>
                )}
              </div>
              {ultimoCorreo ? (
                <div className="mt-1.5 space-y-0.5">
                  <p>Encolado: {fechaHora(ultimoCorreo.creadoEn)}</p>
                  {ultimoCorreo.enviadoEn ? (
                    <p>Enviado: {fechaHora(ultimoCorreo.enviadoEn)}</p>
                  ) : null}
                  {ultimoCorreo.intentos > 0 ? (
                    <p>Intentos de envío: {ultimoCorreo.intentos}</p>
                  ) : null}
                  {ultimoCorreo.error ? (
                    <p className="mt-1 break-words text-red-700">
                      Error: {ultimoCorreo.error}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="mt-1.5">
                  Aún no se ha encolado ningún correo para esta inscripción.
                </p>
              )}
            </div>

            <ReenviarCorreoForm
              inscripcionId={detalle.id}
              pendiente={ultimoCorreo?.estado === 'pendiente'}
              existe={Boolean(ultimoCorreo)}
            />
          </section>

          <section className="rounded-[22px] bg-peach p-4 text-[11px] leading-relaxed text-muted">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-orange-dark">
              Pago de inscripción
            </p>
            <p className="mt-1.5 text-[17px] font-bold text-ink">
              {CONFIG_INSCRIPCION.montoFormateado}{' '}
              <span className="text-[10.5px] font-medium text-muted">M/Cte</span>
            </p>
            <p className="mt-1">
              {CONFIG_INSCRIPCION.banco} · {CONFIG_INSCRIPCION.tipoCuenta}{' '}
              <strong className="font-semibold text-ink">
                {CONFIG_INSCRIPCION.numeroCuenta}
              </strong>
            </p>
            <a
              href={CONFIG_INSCRIPCION.urlPagoWompi}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary mt-3 h-[38px] rounded-[12px] px-3.5 text-[11.5px]"
            >
              Abrir link de pago Wompi
              <ExternalLink size={13} aria-hidden="true" />
            </a>
            <p className="mt-1.5">{CONFIG_INSCRIPCION.notaDocumentos}</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
