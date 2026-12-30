'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  GraduationCap,
  MapPin,
  Send,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import Quimerito from '@/components/ui/Quimerito';
import UniversityMark from '@/components/ui/UniversityMark';
import type { PagoInfo } from '@/lib/admision/config';
import {
  GENEROS,
  PARENTESCOS,
  SEXOS_BIOLOGICOS,
  TIPOS_DOCUMENTO,
} from '@/lib/admision/validation';
import type {
  DepartamentoConMunicipios,
  ProgramaOpcion,
} from '@/lib/oferta/queries';
import type { NivelPrograma } from '@/lib/oferta/normalize';
import { siteConfig } from '@/lib/links';
import { cn } from '@/lib/utils';
import { enviarInscripcion, type InscripcionState } from './actions';

export type ProgramaFormulario = ProgramaOpcion & { imagenLocal: string | null };

interface InscripcionFormProps {
  programas: ProgramaFormulario[];
  departamentos: DepartamentoConMunicipios[];
  pago: PagoInfo;
}

const ESTADO_INICIAL: InscripcionState = { status: 'idle' };

const NIVELES: Array<{ value: NivelPrograma; label: string }> = [
  { value: 'pregrado', label: 'Pregrados' },
  { value: 'posgrado', label: 'Posgrados' },
  { value: 'educacion_continua', label: 'Educación continua' },
];

interface Paso {
  tituloCorto: string;
  titulo: string;
  descripcion: string;
  icono: LucideIcon;
}

const PASOS: Paso[] = [
  {
    tituloCorto: 'Programa',
    titulo: 'Elige tu programa',
    descripcion:
      'Selecciona el nivel y el programa académico al que deseas inscribirte.',
    icono: GraduationCap,
  },
  {
    tituloCorto: 'Datos personales',
    titulo: 'Datos personales',
    descripcion:
      'Diligencia la información tal como aparece en tu documento de identidad.',
    icono: UserRound,
  },
  {
    tituloCorto: 'Contacto',
    titulo: 'Residencia y contacto',
    descripcion:
      'Cuéntanos dónde resides y cómo podemos comunicarnos contigo.',
    icono: MapPin,
  },
  {
    tituloCorto: 'Revisión',
    titulo: 'Revisa y envía',
    descripcion:
      'Verifica tu información, autoriza el tratamiento de datos y envía tu inscripción.',
    icono: ClipboardCheck,
  },
];

const PASO_POR_CAMPO: Record<string, number> = {
  programaId: 0,
  modalidad: 0,
  numeroDocumento: 1,
  tipoDocumento: 1,
  fechaExpedicionDocumento: 1,
  municipioExpedicionId: 1,
  sexoBiologico: 1,
  genero: 1,
  primerNombre: 1,
  segundoNombre: 1,
  primerApellido: 1,
  segundoApellido: 1,
  fechaNacimiento: 1,
  municipioNacimientoId: 1,
  direccionResidencia: 2,
  municipioResidenciaId: 2,
  parentescoContacto: 2,
  celularPrincipal: 2,
  celularAdicional: 2,
  correo: 2,
  correoConfirmacion: 2,
  requiereHomologacion: 3,
  consentimiento: 3,
};

const LABEL = 'block text-[11px] font-semibold text-[#3a1a8c]';
const INPUT =
  'form-input mt-1 border-[#3a1a8c]/20 text-[12.5px] text-ink placeholder:text-muted/60 focus:border-brand-orange focus:outline-none focus:ring-2 focus:ring-brand-orange/25';

interface Resumen {
  nombreCompleto: string;
  tipoDocumento: string;
  numeroDocumento: string;
  fechaExpedicionDocumento: string;
  lugarExpedicion: string;
  fechaNacimiento: string;
  lugarNacimiento: string;
  sexo: string;
  genero: string;
  correo: string;
  celularPrincipal: string;
  celularAdicional: string;
  parentescoContacto: string;
  direccionResidencia: string;
  ciudadResidencia: string;
}

const NIVEL_LABEL: Record<string, string> = {
  pregrado: 'Pregrado',
  posgrado: 'Posgrado',
  educacion_continua: 'Educación continua',
};

function FieldError({ errors, id }: { errors?: string[]; id: string }) {
  if (!errors || errors.length === 0) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-[11px] font-medium text-brand-orange-dark">
      {errors[0]}
    </p>
  );
}

function MunicipioSelect({
  id,
  name,
  label,
  departamentos,
  defaultValue,
  errorId,
  hasError,
}: {
  id: string;
  name: string;
  label: string;
  departamentos: DepartamentoConMunicipios[];
  defaultValue?: string;
  errorId: string;
  hasError: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label} *
      </label>
      <select
        id={id}
        name={name}
        required
        defaultValue={defaultValue ?? ''}
        aria-invalid={hasError || undefined}
        aria-describedby={hasError ? errorId : undefined}
        className={cn(INPUT, hasError && 'border-brand-orange')}
      >
        <option value="" disabled>
          Selecciona un municipio
        </option>
        {departamentos.map((depto) => (
          <optgroup key={depto.id} label={depto.nombre}>
            {depto.municipios.map((municipio) => (
              <option key={municipio.id} value={municipio.id}>
                {municipio.nombre}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

function ResumenFila({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 text-[11.5px]">
      <span className="shrink-0 text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{value || '—'}</span>
    </div>
  );
}

export default function InscripcionForm({
  programas,
  departamentos,
  pago,
}: InscripcionFormProps) {
  const [state, formAction, isPending] = useActionState(enviarInscripcion, ESTADO_INICIAL);
  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const errors = feedbackVisible ? (state.fieldErrors ?? {}) : {};
  const values = state.values ?? {};

  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [stepError, setStepError] = useState<string | null>(null);
  const [resumen, setResumen] = useState<Resumen | null>(null);

  const nivelesDisponibles = NIVELES.filter((nivel) =>
    programas.some((programa) => programa.nivel === nivel.value),
  );
  const [nivelActivo, setNivelActivo] = useState<NivelPrograma>(
    nivelesDisponibles[0]?.value ?? 'pregrado',
  );
  const [programaId, setProgramaId] = useState<number | null>(null);
  const [modalidad, setModalidad] = useState('');

  const municipiosPorId = useMemo(() => {
    const mapa = new Map<number, string>();
    for (const depto of departamentos) {
      for (const municipio of depto.municipios) {
        mapa.set(municipio.id, `${municipio.nombre} · ${depto.nombre}`);
      }
    }
    return mapa;
  }, [departamentos]);

  const seleccionado = programas.find((programa) => programa.id === programaId) ?? null;
  const animClass = direction === 'forward' ? 'miu-step-forward' : 'miu-step-back';

  const irAPaso = (destino: number) => {
    if (destino < 0 || destino >= PASOS.length || destino === step) return;
    setDirection(destino > step ? 'forward' : 'back');
    setStep(destino);
    setStepError(null);
    setFeedbackVisible(false);
  };

  // Si el servidor rechaza campos, abrir la fase donde están.
  useEffect(() => {
    if (state.status !== 'error') return;
    // Sincroniza la fase visible con la respuesta del servidor.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFeedbackVisible(true);
    if (!state.fieldErrors) return;
    const claves = Object.keys(state.fieldErrors).filter(
      (clave) => (state.fieldErrors?.[clave]?.length ?? 0) > 0,
    );
    if (claves.length === 0) return;
    const destino = Math.min(...claves.map((clave) => PASO_POR_CAMPO[clave] ?? 1));
    setDirection('forward');
    setStep(destino);
    setStepError(null);
  }, [state]);

  // Resumen de la fase final (lee los valores actuales del formulario).
  useEffect(() => {
    if (step !== 3 || !formRef.current) return;
    const fd = new FormData(formRef.current);
    const valor = (clave: string) => String(fd.get(clave) ?? '').trim();
    const municipio = (clave: string) =>
      municipiosPorId.get(Number(valor(clave))) ?? '—';
    const sexo =
      SEXOS_BIOLOGICOS.find((opcion) => opcion.value === valor('sexoBiologico'))?.label ?? '—';
    const nombreCompleto = [
      valor('primerNombre'),
      valor('segundoNombre'),
      valor('primerApellido'),
      valor('segundoApellido'),
    ]
      .filter(Boolean)
      .join(' ');

    // El resumen se calcula al entrar a la fase 4 leyendo los campos del formulario.
    setResumen({
      nombreCompleto,
      tipoDocumento: valor('tipoDocumento'),
      numeroDocumento: valor('numeroDocumento'),
      fechaExpedicionDocumento: valor('fechaExpedicionDocumento'),
      lugarExpedicion: municipio('municipioExpedicionId'),
      fechaNacimiento: valor('fechaNacimiento'),
      lugarNacimiento: municipio('municipioNacimientoId'),
      sexo,
      genero: valor('genero'),
      correo: valor('correo'),
      celularPrincipal: valor('celularPrincipal'),
      celularAdicional: valor('celularAdicional'),
      parentescoContacto: valor('parentescoContacto'),
      direccionResidencia: valor('direccionResidencia'),
      ciudadResidencia: municipio('municipioResidenciaId'),
    });
  }, [step, municipiosPorId]);

  const controlesDePaso = (paso: number): Array<HTMLInputElement | HTMLSelectElement> => {
    const contenedor = formRef.current?.querySelector<HTMLElement>(`[data-step="${paso}"]`);
    if (!contenedor) return [];
    return Array.from(
      contenedor.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
        'input, select, textarea',
      ),
    ).filter((control) => !control.disabled && control.type !== 'hidden');
  };

  const cambiarNivel = (nivel: NivelPrograma) => {
    setNivelActivo(nivel);
    if (seleccionado && seleccionado.nivel !== nivel) {
      setProgramaId(null);
      setModalidad('');
    }
    setStepError(null);
  };

  const elegirPrograma = (programa: ProgramaFormulario) => {
    setProgramaId(programa.id);
    if (programa.modalidades.length === 1) {
      setModalidad(programa.modalidades[0]);
    } else if (!programa.modalidades.includes(modalidad)) {
      setModalidad('');
    }
    setStepError(null);
  };

  const siguiente = () => {
    setStepError(null);
    if (step === 0) {
      if (!seleccionado) {
        setStepError('Selecciona un programa académico para continuar.');
        return;
      }
      if (!modalidad) {
        setStepError('Selecciona la modalidad del programa para continuar.');
        return;
      }
      irAPaso(1);
      return;
    }
    const invalido = controlesDePaso(step).find((control) => !control.checkValidity());
    if (invalido) {
      invalido.reportValidity();
      invalido.focus();
      return;
    }
    irAPaso(step + 1);
  };

  const anterior = () => {
    if (step > 0) {
      setStepError(null);
      irAPaso(step - 1);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (!seleccionado) {
      event.preventDefault();
      irAPaso(0);
      setStepError('Selecciona un programa académico para continuar.');
      return;
    }
    if (!modalidad) {
      event.preventDefault();
      irAPaso(0);
      setStepError('Selecciona la modalidad del programa para continuar.');
      return;
    }
    for (let paso = 1; paso < PASOS.length; paso += 1) {
      const invalido = controlesDePaso(paso).find((control) => !control.checkValidity());
      if (invalido) {
        event.preventDefault();
        irAPaso(paso);
        window.setTimeout(() => {
          invalido.reportValidity();
          invalido.focus();
        }, 80);
        return;
      }
    }
    // Todo válido: React ejecuta la Server Action con el FormData.
  };

  const formKey =
    state.status === 'error' && state.values
      ? `error-${state.message ?? ''}-${Object.values(state.values).join('|')}`
      : 'inicial';

  if (state.status === 'success' && state.radicado && state.comprobante) {
    const c = state.comprobante;
    const nombreCompleto = [
      c.primerNombre,
      c.segundoNombre,
      c.primerApellido,
      c.segundoApellido,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-12" aria-live="polite">
        <section className="miu-bento-card card flex min-h-0 flex-col overflow-hidden rounded-[24px] p-0 lg:col-span-8">
          <div className="hero-gradient relative shrink-0 overflow-hidden px-5 pb-5 pt-5 text-white sm:px-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-white/[0.07]"
            />
            <div className="relative flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="pill bg-white/15 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/90">
                  Inscripción enviada
                </span>
                <h2 className="mt-2 flex items-center gap-2 text-[22px] font-bold leading-tight tracking-[-0.015em]">
                  <CheckCircle2 size={22} aria-hidden="true" />
                  ¡Tu inscripción fue enviada!
                </h2>
                <p className="mt-1 max-w-[520px] text-[12px] leading-relaxed text-white/80">
                  Recibimos tus datos correctamente. Este es el resumen de todo lo
                  que registraste.
                </p>
              </div>
              <div className="rounded-[16px] bg-white/10 px-3.5 py-2.5 text-right ring-1 ring-white/15">
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-white/65">
                  Número de radicado
                </p>
                <p className="mt-0.5 select-all text-[17px] font-bold tracking-[0.02em]">
                  {state.radicado}
                </p>
              </div>
            </div>
          </div>

          <div className="min-h-0 flex-1 px-4 py-4 sm:px-5 lg:overflow-y-auto">
            <div className="grid gap-3 md:grid-cols-2">
              <article className="rounded-[18px] border border-line bg-app-bg p-3.5 md:col-span-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Programa académico
                </p>
                <div className="mt-1.5 flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold leading-snug text-ink">
                      {c.programaTitulo}
                    </p>
                    <p className="mt-0.5 text-[10.5px] leading-snug text-muted">
                      {c.programaFacultad}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="pill pill-lavender text-[9.5px]">
                      {NIVEL_LABEL[c.programaNivel] ?? c.programaNivel}
                    </span>
                    <span className="pill pill-peach text-[9.5px]">{c.modalidad}</span>
                  </div>
                </div>
              </article>

              <article className="rounded-[18px] border border-line bg-white p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Datos personales
                </p>
                <div className="mt-2 space-y-1.5">
                  <ResumenFila label="Nombre completo" value={nombreCompleto} />
                  <ResumenFila
                    label="Documento"
                    value={`${c.tipoDocumento} ${c.numeroDocumento}`}
                  />
                  <ResumenFila
                    label="Expedición"
                    value={`${c.fechaExpedicionDocumento} · ${c.municipioExpedicion}`}
                  />
                  <ResumenFila
                    label="Nacimiento"
                    value={`${c.fechaNacimiento} · ${c.municipioNacimiento}`}
                  />
                  <ResumenFila label="Sexo biológico" value={c.sexoBiologico} />
                  <ResumenFila label="Género" value={c.genero} />
                </div>
              </article>

              <article className="rounded-[18px] border border-line bg-white p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Residencia y contacto
                </p>
                <div className="mt-2 space-y-1.5">
                  <ResumenFila label="Correo electrónico" value={c.correo} />
                  <ResumenFila label="Celular (Colombia)" value={c.celularPrincipal} />
                  <ResumenFila
                    label="Celular adicional"
                    value={`${c.celularAdicional} · ${c.parentescoContacto}`}
                  />
                  <ResumenFila label="Dirección" value={c.direccionResidencia} />
                  <ResumenFila label="Ciudad de residencia" value={c.municipioResidencia} />
                </div>
              </article>

              <article className="rounded-[18px] bg-lavender p-3.5 md:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                  <div>
                    <p className="font-semibold text-ink">
                      {c.requiereHomologacion
                        ? 'Requiere proceso de homologación'
                        : 'Estudiante de proceso regular'}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-muted">
                      {c.requiereHomologacion
                        ? 'Tu solicitud será revisada por la Universidad.'
                        : 'No marcaste la casilla de homologación.'}
                    </p>
                  </div>
                  <span className="pill bg-white text-[10px] font-semibold text-brand-purple">
                    Autorización de datos aceptada
                  </span>
                </div>
              </article>

              <article className="rounded-[18px] border border-line bg-white p-3.5 md:col-span-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                      Pago de inscripción
                    </p>
                    <p className="mt-1 text-[18px] font-bold text-ink">
                      {pago.montoFormateado}{' '}
                      <span className="text-[11px] font-medium text-muted">M/Cte</span>
                    </p>
                  </div>
                  <div className="rounded-[12px] bg-lavender px-3 py-2 text-right text-[11px] leading-snug">
                    <p className="font-semibold text-ink">{pago.banco}</p>
                    <p className="text-muted">
                      {pago.tipoCuenta} ·{' '}
                      <span className="font-semibold text-brand-purple">
                        {pago.numeroCuenta}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <a
                    href={pago.urlPagoWompi}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary h-[40px] rounded-[12px] px-4 text-[12px]"
                  >
                    Pagar con {pago.pasarelaPago}
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                  <p className="text-[10.5px] leading-snug text-muted">
                    Pago en línea seguro con {pago.pasarelaPago}.
                    También puedes consignar en la cuenta bancaria.
                  </p>
                </div>
                <p className="mt-3 text-[10.5px] font-semibold text-ink">
                  Requisitos de inscripción
                </p>
                <ul className="mt-1.5 space-y-1">
                  {pago.requisitos.map((requisito) => (
                    <li
                      key={requisito}
                      className="flex items-start gap-2 text-[10.5px] leading-snug text-muted"
                    >
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-orange" />
                      {requisito}
                    </li>
                  ))}
                </ul>
                <p className="mt-2.5 text-[10.5px] leading-relaxed text-muted">
                  {pago.notaDocumentos}{' '}
                  <a
                    href={pago.urlPreguntasFrecuentes}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-brand-purple underline underline-offset-2"
                  >
                    Ver preguntas frecuentes
                  </a>
                </p>
              </article>
            </div>
          </div>

          <footer className="flex shrink-0 flex-col gap-2 border-t border-line bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <a
              href="/admision"
              className="btn btn-secondary h-[42px] justify-center rounded-[14px] text-[12.5px]"
            >
              Hacer otra inscripción
            </a>
            <Link
              href="/login"
              className="btn btn-primary h-[42px] justify-center rounded-[14px] px-4 text-[12.5px]"
            >
              Ir a iniciar sesión
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </footer>
        </section>

        <aside
          className="miu-bento-card card flex min-h-0 flex-col overflow-y-auto rounded-[24px] p-5 lg:col-span-4"
          style={{ animationDelay: '100ms' }}
        >
          <h2 className="text-[14px] font-bold text-ink">¿Qué sigue?</h2>
          <ol className="mt-4 space-y-3.5">
            {[
              'La Universidad revisará tu inscripción y verificará tus datos.',
              'Si tu proceso avanza, te contactará al correo electrónico registrado.',
              'Cuando te asigne credenciales podrás ingresar como Aspirante Uniautónoma desde el inicio de sesión.',
            ].map((texto, index) => (
              <li key={texto} className="flex items-start gap-3 text-[12px] leading-relaxed text-muted">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lavender-strong text-[11px] font-bold text-brand-purple">
                  {index + 1}
                </span>
                {texto}
              </li>
            ))}
          </ol>
          <div className="mt-auto flex items-end gap-3 pt-5">
            <div className="min-w-0 flex-1 rounded-[16px] bg-peach p-3.5 text-[11px] leading-relaxed text-muted">
              <strong className="font-semibold text-ink">Guarda tu radicado.</strong>{' '}
              Es tu referencia para consultar el estado de tu proceso.
            </div>
            <Quimerito
              variant="inscripcion"
              className="w-[88px] shrink-0 drop-shadow-[0_8px_18px_rgba(59,30,138,0.18)]"
              sizes="88px"
            />
          </div>
        </aside>
      </div>
    );
  }

  if (programas.length === 0 || departamentos.length === 0) {
    return (
      <div className="grid min-h-0 flex-1 place-items-center">
        <section className="miu-bento-card card max-w-md rounded-[24px] p-6 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-lavender text-brand-purple">
            <GraduationCap size={24} aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-[17px] font-bold text-ink">Catálogo en actualización</h2>
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
            Estamos cargando la oferta académica y los municipios. Vuelve a
            intentarlo en unos minutos.
          </p>
        </section>
      </div>
    );
  }

  const programasNivel = programas.filter((programa) => programa.nivel === nivelActivo);
  const pasoActual = PASOS[step];
  const IconoPaso = pasoActual.icono;
  const progreso = ((step + 1) / PASOS.length) * 100;

  return (
    <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-12">
      {/* Columna izquierda: bento de información, carrera seleccionada y fases */}
      <aside className="flex min-h-0 flex-col gap-3 lg:col-span-4 lg:overflow-y-auto xl:col-span-4">
        {/* `shrink-0`: evita que la card se comprima dentro del aside con scroll
            y recorte el texto de la descripción en pantallas bajas. */}
        <div className="miu-bento-card hero-gradient relative shrink-0 overflow-hidden rounded-[24px] p-5 text-white shadow-[0_14px_30px_rgba(59,30,138,0.22)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -top-20 h-52 w-52 rounded-full bg-white/[0.07]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-12 h-40 w-40 rounded-full bg-white/[0.05]"
          />
          <div className="relative flex items-start justify-between gap-3">
            <span className="pill bg-white/15 text-[9px] font-semibold uppercase tracking-[0.08em] text-white/90 sm:text-[9.5px] sm:tracking-[0.12em]">
              Inscripción de aspirantes
            </span>
            <UniversityMark className="w-[72px] shrink-0 xl:w-[86px]" priority />
          </div>
          <div className="relative mt-4 flex items-end justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="text-[20px] font-bold leading-[1.1] tracking-[-0.02em] xl:text-[28px]">
                ¡Haz parte de esta familia!
              </h1>
              <p className="mt-2 text-[12px] leading-relaxed text-white/80">
                Elige tu programa, completa tus datos y envía tu inscripción en
                pocos minutos. Es gratuita y 100% en línea.
              </p>
            </div>
            <Quimerito
              variant="inscripcion"
              priority
              float
              className="-mb-4 -mr-2 w-[92px] shrink-0 drop-shadow-[0_12px_24px_rgba(20,8,60,0.4)] sm:w-[118px] lg:w-[132px] xl:w-[146px]"
              sizes="(max-width: 640px) 92px, (max-width: 1024px) 139px, 146px"
            />
          </div>
        </div>

        <div className="hidden shrink-0 flex-col gap-3 lg:flex">
          <div
            className="miu-bento-card card rounded-[24px] p-4"
            style={{ animationDelay: '80ms' }}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                Carrera seleccionada
              </p>
              {seleccionado ? (
                <span className="pill pill-lavender text-[9.5px]">
                  {NIVEL_LABEL[seleccionado.nivel] ?? seleccionado.nivel}
                </span>
              ) : null}
            </div>
            {seleccionado ? (
              <>
                <p className="mt-2 text-[13.5px] font-bold leading-snug text-ink">
                  {seleccionado.titulo}
                </p>
                <p className="mt-0.5 text-[10.5px] leading-snug text-muted">
                  {seleccionado.facultad}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="pill pill-lavender text-[9.5px]">{seleccionado.duracion}</span>
                  {seleccionado.creditos ? (
                    <span className="pill pill-lavender text-[9.5px]">
                      {seleccionado.creditos} créditos
                    </span>
                  ) : null}
                  <span className="pill pill-peach text-[9.5px]">
                    {modalidad || 'Modalidad por elegir'}
                  </span>
                </div>
              </>
            ) : (
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                Aún no has elegido tu programa. Selecciónalo en la fase 1 del
                formulario.
              </p>
            )}
          </div>

          <nav
            aria-label="Fases de la inscripción"
            className="miu-bento-card card rounded-[24px] p-4"
            style={{ animationDelay: '150ms' }}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12.5px] font-bold text-ink">Fases de tu inscripción</p>
              <span className="pill pill-lavender text-[9.5px]">
                {step + 1} de {PASOS.length}
              </span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-lavender">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,#f2542d,#3b1e8a)] transition-[width] duration-500 ease-out"
                style={{ width: `${progreso}%` }}
              />
            </div>
            <ol className="mt-3 space-y-1">
              {PASOS.map((paso, index) => {
                const activo = index === step;
                const completado = index < step;
                const Icono = paso.icono;
                return (
                  <li key={paso.titulo}>
                    <button
                      type="button"
                      disabled={!completado}
                      onClick={() => irAPaso(index)}
                      aria-current={activo ? 'step' : undefined}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-[14px] px-2.5 py-2 text-left transition',
                        activo && 'bg-lavender',
                        completado && 'hover:bg-lavender/70',
                        !activo && !completado && 'opacity-60',
                      )}
                    >
                      <span
                        className={cn(
                          'grid h-8 w-8 shrink-0 place-items-center rounded-[11px] text-[11px] font-bold transition-colors',
                          activo &&
                            'bg-brand-purple text-white shadow-[0_6px_14px_rgba(58,26,140,0.25)]',
                          completado && 'bg-success-bg text-success-text',
                          !activo && !completado && 'bg-lavender-strong text-brand-purple',
                        )}
                      >
                        {completado ? (
                          <Check size={15} aria-hidden="true" />
                        ) : (
                          <Icono size={15} aria-hidden="true" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span
                          className={cn(
                            'block text-[12px] font-semibold leading-tight',
                            activo ? 'text-brand-purple' : 'text-ink',
                          )}
                        >
                          {paso.tituloCorto}
                        </span>
                        <span className="mt-0.5 block text-[10px] leading-snug text-muted">
                          {completado ? 'Completado · clic para editar' : `Paso ${index + 1}`}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div
            className="miu-bento-card rounded-[20px] bg-peach p-3.5 text-[10.5px] leading-relaxed text-muted"
            style={{ animationDelay: '220ms' }}
          >
            <strong className="font-semibold text-ink">Tus datos están seguros.</strong>{' '}
            Solo se guardan cuando envías la inscripción y se usan para tu proceso
            de admisión.
          </div>
        </div>
      </aside>

      {/* Columna derecha: selección de programa y fases del formulario */}
      <form
        ref={formRef}
        action={formAction}
        onSubmit={handleSubmit}
        noValidate
        className="flex min-h-0 flex-col lg:col-span-8"
      >
        {/* Honeypot anti-bots */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="sitioWeb">No completar</label>
          <input id="sitioWeb" name="sitioWeb" type="text" tabIndex={-1} autoComplete="off" />
        </div>
        <input type="hidden" name="programaId" value={programaId ?? ''} />
        <input type="hidden" name="modalidad" value={modalidad} />

        <div className="card flex min-h-0 flex-1 flex-col overflow-hidden rounded-[24px]">
          {/* Progreso compacto en móvil/tablet */}
          <div className="flex shrink-0 items-center gap-3 border-b border-line px-4 py-3 lg:hidden">
            <div className="flex items-center gap-1.5">
              {PASOS.map((paso, index) => (
                <span
                  key={paso.titulo}
                  className={cn(
                    'h-1.5 rounded-full transition-all duration-300',
                    index === step && 'w-7 bg-brand-orange',
                    index < step && 'w-1.5 bg-brand-purple',
                    index > step && 'w-1.5 bg-[#3a1a8c]/15',
                  )}
                />
              ))}
            </div>
            <p className="text-[11px] font-semibold text-ink">
              Fase {step + 1} de {PASOS.length} · {pasoActual.tituloCorto}
            </p>
          </div>

          {/* Título de la fase actual */}
          <div className="flex shrink-0 items-start justify-between gap-3 px-4 pb-2 pt-4 sm:px-5 lg:pt-5">
            <div key={`titulo-${step}`} className="miu-step-title min-w-0">
              <span className="pill bg-peach text-[9.5px] font-semibold text-brand-orange-dark">
                Fase {step + 1} de {PASOS.length}
              </span>
              <h2 className="mt-1.5 text-[20px] font-bold leading-tight tracking-[-0.015em] text-ink sm:text-[22px]">
                {pasoActual.titulo}
              </h2>
              <p className="mt-0.5 text-[11.5px] leading-snug text-muted">
                {pasoActual.descripcion}
              </p>
            </div>
            <span
              key={`icono-${step}`}
              className="miu-step-title hidden h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-lavender text-brand-purple sm:grid"
            >
              <IconoPaso size={20} aria-hidden="true" />
            </span>
          </div>

          {/* Contenido de la fase (scroll interno en escritorio) */}
          <div className="min-h-0 flex-1 px-4 pb-4 pt-2 sm:px-5 lg:overflow-y-auto">
            {state.status === 'error' && feedbackVisible && state.message && (
              <div
                role="alert"
                className="mb-3 rounded-[14px] border border-brand-orange/40 bg-brand-orange/10 p-3 text-[12px] font-medium text-brand-orange-dark"
              >
                {state.message}
              </div>
            )}

            <div key={formKey}>
              {/* FASE 1: Programa */}
              <section
                data-step={0}
                hidden={step !== 0}
                aria-label="Selección de programa"
                className={cn(step === 0 && animClass)}
              >
                <div
                  role="tablist"
                  aria-label="Nivel del programa académico"
                  className="flex flex-wrap gap-1.5 rounded-[16px] bg-lavender p-1.5"
                >
                  {nivelesDisponibles.map((nivel) => {
                    const activo = nivel.value === nivelActivo;
                    return (
                      <button
                        key={nivel.value}
                        type="button"
                        role="tab"
                        aria-selected={activo}
                        onClick={() => cambiarNivel(nivel.value)}
                        className={cn(
                          'flex-1 rounded-[12px] px-3 py-2 text-[12px] font-semibold transition',
                          activo
                            ? 'bg-brand-purple text-white shadow-[0_6px_14px_rgba(58,26,140,0.25)]'
                            : 'text-brand-purple hover:bg-white/70',
                        )}
                      >
                        {nivel.label}
                      </button>
                    );
                  })}
                </div>

                <div
                  role="tabpanel"
                  aria-label={NIVELES.find((n) => n.value === nivelActivo)?.label}
                  className="mt-3 grid gap-2 sm:grid-cols-2"
                >
                  {programasNivel.map((programa) => {
                    const activo = programaId === programa.id;
                    return (
                      <button
                        key={programa.id}
                        type="button"
                        aria-pressed={activo}
                        onClick={() => elegirPrograma(programa)}
                        className={cn(
                          'flex w-full items-start gap-2.5 rounded-[16px] border p-3 text-left transition active:scale-[0.995]',
                          activo
                            ? 'border-brand-purple bg-lavender ring-2 ring-brand-purple/20'
                            : 'border-line bg-white hover:border-brand-purple/30 hover:bg-lavender/40',
                        )}
                      >
                        {programa.imagenLocal ? (
                          <Image
                            src={programa.imagenLocal}
                            alt=""
                            width={44}
                            height={44}
                            className="h-11 w-11 shrink-0 rounded-[11px] object-cover"
                          />
                        ) : (
                          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[11px] bg-lavender-strong text-brand-purple">
                            <GraduationCap size={19} aria-hidden="true" />
                          </span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block text-[12px] font-bold leading-snug text-ink">
                            {programa.titulo}
                          </span>
                          <span className="mt-0.5 block text-[10px] leading-snug text-muted">
                            {programa.facultad}
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[9.5px] font-medium text-muted">
                            <span>{programa.duracion}</span>
                            {programa.creditos ? <span>· {programa.creditos} créditos</span> : null}
                            <span className="pill pill-peach ml-auto text-[9px]">
                              {programa.modalidades.join(' / ')}
                            </span>
                          </span>
                        </span>
                        {activo ? (
                          <CheckCircle2
                            size={17}
                            className="mt-0.5 shrink-0 text-brand-purple"
                            aria-hidden="true"
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                <FieldError id="programaId-error" errors={errors.programaId} />
                <FieldError id="modalidad-error" errors={errors.modalidad} />

                {seleccionado && (
                  <div className="mt-3 rounded-[16px] bg-app-bg p-3.5">
                    <p className="text-[11.5px] font-semibold text-ink">
                      Programa seleccionado:{' '}
                      <span className="text-brand-purple">{seleccionado.titulo}</span>
                    </p>
                    {seleccionado.modalidades.length > 1 ? (
                      <div className="mt-2">
                        <p id="modalidad-label" className="text-[11px] font-semibold text-ink">
                          Selecciona la modalidad *
                        </p>
                        <div
                          role="group"
                          aria-labelledby="modalidad-label"
                          className="mt-1.5 flex flex-wrap gap-2"
                        >
                          {seleccionado.modalidades.map((item) => {
                            const activa = modalidad === item;
                            return (
                              <button
                                key={item}
                                type="button"
                                aria-pressed={activa}
                                onClick={() => {
                                  setModalidad(item);
                                  setStepError(null);
                                }}
                                className={cn(
                                  'rounded-full border px-3.5 py-1.5 text-[11.5px] font-semibold transition',
                                  activa
                                    ? 'border-brand-orange bg-brand-orange text-white'
                                    : 'border-[#3a1a8c]/20 bg-white text-brand-purple hover:border-brand-orange/50',
                                )}
                              >
                                {item}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <p className="mt-1 text-[10.5px] text-muted">
                        Modalidad:{' '}
                        <span className="font-semibold text-ink">
                          {seleccionado.modalidades[0]}
                        </span>
                      </p>
                    )}
                  </div>
                )}

                {stepError && (
                  <p
                    role="alert"
                    className="mt-3 rounded-[12px] border border-brand-orange/40 bg-brand-orange/10 px-3 py-2 text-[11.5px] font-medium text-brand-orange-dark"
                  >
                    {stepError}
                  </p>
                )}
              </section>

              {/* FASE 2: Datos personales */}
              <section
                data-step={1}
                hidden={step !== 1}
                aria-label="Datos personales"
                className={cn(step === 1 && animClass)}
              >
                <div className="grid gap-x-3 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
                  <div>
                    <label htmlFor="numeroDocumento" className={LABEL}>
                      Documento de identidad *
                    </label>
                    <input
                      id="numeroDocumento"
                      name="numeroDocumento"
                      type="text"
                      required
                      maxLength={32}
                      inputMode="numeric"
                      autoComplete="off"
                      defaultValue={values.numeroDocumento ?? ''}
                      aria-invalid={Boolean(errors.numeroDocumento) || undefined}
                      aria-describedby="numeroDocumento-error"
                      className={cn(INPUT, errors.numeroDocumento && 'border-brand-orange')}
                    />
                    <FieldError id="numeroDocumento-error" errors={errors.numeroDocumento} />
                  </div>
                  <div>
                    <label htmlFor="tipoDocumento" className={LABEL}>
                      Tipo de documento *
                    </label>
                    <select
                      id="tipoDocumento"
                      name="tipoDocumento"
                      required
                      defaultValue={values.tipoDocumento ?? ''}
                      aria-invalid={Boolean(errors.tipoDocumento) || undefined}
                      className={cn(INPUT, errors.tipoDocumento && 'border-brand-orange')}
                    >
                      <option value="" disabled>
                        Selecciona una opción
                      </option>
                      {TIPOS_DOCUMENTO.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    <FieldError id="tipoDocumento-error" errors={errors.tipoDocumento} />
                  </div>
                  <div>
                    <label htmlFor="fechaExpedicionDocumento" className={LABEL}>
                      Fecha de expedición del documento *
                    </label>
                    <input
                      id="fechaExpedicionDocumento"
                      name="fechaExpedicionDocumento"
                      type="date"
                      required
                      min="1900-01-01"
                      max={new Date().toISOString().slice(0, 10)}
                      defaultValue={values.fechaExpedicionDocumento ?? ''}
                      aria-invalid={Boolean(errors.fechaExpedicionDocumento) || undefined}
                      className={cn(INPUT, errors.fechaExpedicionDocumento && 'border-brand-orange')}
                    />
                    <FieldError
                      id="fechaExpedicionDocumento-error"
                      errors={errors.fechaExpedicionDocumento}
                    />
                  </div>
                  <div>
                    <MunicipioSelect
                      id="municipioExpedicionId"
                      name="municipioExpedicionId"
                      label="Ciudad de expedición del documento"
                      departamentos={departamentos}
                      defaultValue={values.municipioExpedicionId}
                      errorId="municipioExpedicionId-error"
                      hasError={Boolean(errors.municipioExpedicionId)}
                    />
                    <FieldError
                      id="municipioExpedicionId-error"
                      errors={errors.municipioExpedicionId}
                    />
                  </div>

                  <div>
                    <label htmlFor="primerNombre" className={LABEL}>
                      Primer nombre *
                    </label>
                    <input
                      id="primerNombre"
                      name="primerNombre"
                      type="text"
                      required
                      maxLength={80}
                      autoComplete="given-name"
                      defaultValue={values.primerNombre ?? ''}
                      aria-invalid={Boolean(errors.primerNombre) || undefined}
                      className={cn(INPUT, errors.primerNombre && 'border-brand-orange')}
                    />
                    <FieldError id="primerNombre-error" errors={errors.primerNombre} />
                  </div>
                  <div>
                    <label htmlFor="segundoNombre" className={LABEL}>
                      Segundo nombre
                    </label>
                    <input
                      id="segundoNombre"
                      name="segundoNombre"
                      type="text"
                      maxLength={80}
                      autoComplete="additional-name"
                      defaultValue={values.segundoNombre ?? ''}
                      aria-invalid={Boolean(errors.segundoNombre) || undefined}
                      className={cn(INPUT, errors.segundoNombre && 'border-brand-orange')}
                    />
                    <FieldError id="segundoNombre-error" errors={errors.segundoNombre} />
                  </div>
                  <div>
                    <label htmlFor="primerApellido" className={LABEL}>
                      Primer apellido *
                    </label>
                    <input
                      id="primerApellido"
                      name="primerApellido"
                      type="text"
                      required
                      maxLength={80}
                      autoComplete="family-name"
                      defaultValue={values.primerApellido ?? ''}
                      aria-invalid={Boolean(errors.primerApellido) || undefined}
                      className={cn(INPUT, errors.primerApellido && 'border-brand-orange')}
                    />
                    <FieldError id="primerApellido-error" errors={errors.primerApellido} />
                  </div>
                  <div>
                    <label htmlFor="segundoApellido" className={LABEL}>
                      Segundo apellido
                    </label>
                    <input
                      id="segundoApellido"
                      name="segundoApellido"
                      type="text"
                      maxLength={80}
                      defaultValue={values.segundoApellido ?? ''}
                      aria-invalid={Boolean(errors.segundoApellido) || undefined}
                      className={cn(INPUT, errors.segundoApellido && 'border-brand-orange')}
                    />
                    <FieldError id="segundoApellido-error" errors={errors.segundoApellido} />
                  </div>
                  <div>
                    <label htmlFor="fechaNacimiento" className={LABEL}>
                      Fecha de nacimiento *
                    </label>
                    <input
                      id="fechaNacimiento"
                      name="fechaNacimiento"
                      type="date"
                      required
                      min="1900-01-01"
                      max={new Date().toISOString().slice(0, 10)}
                      defaultValue={values.fechaNacimiento ?? ''}
                      aria-invalid={Boolean(errors.fechaNacimiento) || undefined}
                      className={cn(INPUT, errors.fechaNacimiento && 'border-brand-orange')}
                    />
                    <FieldError id="fechaNacimiento-error" errors={errors.fechaNacimiento} />
                  </div>
                  <div>
                    <MunicipioSelect
                      id="municipioNacimientoId"
                      name="municipioNacimientoId"
                      label="Lugar de nacimiento"
                      departamentos={departamentos}
                      defaultValue={values.municipioNacimientoId}
                      errorId="municipioNacimientoId-error"
                      hasError={Boolean(errors.municipioNacimientoId)}
                    />
                    <FieldError
                      id="municipioNacimientoId-error"
                      errors={errors.municipioNacimientoId}
                    />
                  </div>
                  <div>
                    <fieldset>
                      <legend className={LABEL}>Sexo biológico *</legend>
                      <div className="mt-2 flex h-[38px] flex-wrap items-center gap-4">
                        {SEXOS_BIOLOGICOS.map((option) => (
                          <label
                            key={option.value}
                            className="flex cursor-pointer items-center gap-2 text-[12.5px] text-ink"
                          >
                            <input
                              type="radio"
                              name="sexoBiologico"
                              value={option.value}
                              required
                              defaultChecked={values.sexoBiologico === option.value}
                              className="h-4 w-4 accent-[#3a1a8c]"
                            />
                            {option.label}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <FieldError id="sexoBiologico-error" errors={errors.sexoBiologico} />
                  </div>
                  <div>
                    <label htmlFor="genero" className={LABEL}>
                      Género *
                    </label>
                    <select
                      id="genero"
                      name="genero"
                      required
                      defaultValue={values.genero ?? ''}
                      aria-invalid={Boolean(errors.genero) || undefined}
                      className={cn(INPUT, errors.genero && 'border-brand-orange')}
                    >
                      <option value="" disabled>
                        Selecciona una opción
                      </option>
                      {GENEROS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    <FieldError id="genero-error" errors={errors.genero} />
                  </div>
                </div>
              </section>

              {/* FASE 3: Residencia y contacto */}
              <section
                data-step={2}
                hidden={step !== 2}
                aria-label="Residencia y contacto"
                className={cn(step === 2 && animClass)}
              >
                <div className="grid gap-x-3 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
                  <div className="sm:col-span-2 xl:col-span-3">
                    <label htmlFor="direccionResidencia" className={LABEL}>
                      Dirección de residencia actual *
                    </label>
                    <input
                      id="direccionResidencia"
                      name="direccionResidencia"
                      type="text"
                      required
                      maxLength={200}
                      autoComplete="street-address"
                      placeholder="Ej. Vereda San Bernardino"
                      defaultValue={values.direccionResidencia ?? ''}
                      aria-invalid={Boolean(errors.direccionResidencia) || undefined}
                      className={cn(INPUT, errors.direccionResidencia && 'border-brand-orange')}
                    />
                    <FieldError id="direccionResidencia-error" errors={errors.direccionResidencia} />
                  </div>
                  <div>
                    <MunicipioSelect
                      id="municipioResidenciaId"
                      name="municipioResidenciaId"
                      label="Ciudad de residencia actual"
                      departamentos={departamentos}
                      defaultValue={values.municipioResidenciaId}
                      errorId="municipioResidenciaId-error"
                      hasError={Boolean(errors.municipioResidenciaId)}
                    />
                    <FieldError
                      id="municipioResidenciaId-error"
                      errors={errors.municipioResidenciaId}
                    />
                  </div>
                  <div>
                    <label htmlFor="parentescoContacto" className={LABEL}>
                      Parentesco del contacto adicional *
                    </label>
                    <select
                      id="parentescoContacto"
                      name="parentescoContacto"
                      required
                      defaultValue={values.parentescoContacto ?? ''}
                      aria-invalid={Boolean(errors.parentescoContacto) || undefined}
                      className={cn(INPUT, errors.parentescoContacto && 'border-brand-orange')}
                    >
                      <option value="" disabled>
                        Selecciona una opción
                      </option>
                      {PARENTESCOS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    <FieldError id="parentescoContacto-error" errors={errors.parentescoContacto} />
                  </div>
                  <div>
                    <label htmlFor="celularPrincipal" className={LABEL}>
                      Celular (Colombia) *
                    </label>
                    <input
                      id="celularPrincipal"
                      name="celularPrincipal"
                      type="tel"
                      required
                      maxLength={32}
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="Ej. 311 767 6493"
                      defaultValue={values.celularPrincipal ?? ''}
                      aria-invalid={Boolean(errors.celularPrincipal) || undefined}
                      className={cn(INPUT, errors.celularPrincipal && 'border-brand-orange')}
                    />
                    <FieldError id="celularPrincipal-error" errors={errors.celularPrincipal} />
                  </div>
                  <div>
                    <label htmlFor="celularAdicional" className={LABEL}>
                      Celular adicional *
                    </label>
                    <input
                      id="celularAdicional"
                      name="celularAdicional"
                      type="tel"
                      required
                      maxLength={32}
                      inputMode="tel"
                      placeholder="Ej. 313 532 5273"
                      defaultValue={values.celularAdicional ?? ''}
                      aria-invalid={Boolean(errors.celularAdicional) || undefined}
                      className={cn(INPUT, errors.celularAdicional && 'border-brand-orange')}
                    />
                    <FieldError id="celularAdicional-error" errors={errors.celularAdicional} />
                  </div>
                  <div>
                    <label htmlFor="correo" className={LABEL}>
                      Correo electrónico *
                    </label>
                    <input
                      id="correo"
                      name="correo"
                      type="email"
                      required
                      maxLength={254}
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="tu-correo@ejemplo.com"
                      defaultValue={values.correo ?? ''}
                      aria-invalid={Boolean(errors.correo) || undefined}
                      className={cn(INPUT, errors.correo && 'border-brand-orange')}
                    />
                    <FieldError id="correo-error" errors={errors.correo} />
                  </div>
                  <div>
                    <label htmlFor="correoConfirmacion" className={LABEL}>
                      Digite nuevamente el correo electrónico *
                    </label>
                    <input
                      id="correoConfirmacion"
                      name="correoConfirmacion"
                      type="email"
                      required
                      maxLength={254}
                      inputMode="email"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="Confirma tu correo"
                      defaultValue={values.correoConfirmacion ?? ''}
                      aria-invalid={Boolean(errors.correoConfirmacion) || undefined}
                      className={cn(INPUT, errors.correoConfirmacion && 'border-brand-orange')}
                    />
                    <FieldError
                      id="correoConfirmacion-error"
                      errors={errors.correoConfirmacion}
                    />
                  </div>
                </div>
              </section>

              {/* FASE 4: Revisión, homologación y autorización */}
              <section
                data-step={3}
                hidden={step !== 3}
                aria-label="Revisión y envío"
                className={cn('space-y-3', step === 3 && animClass)}
              >
                <div className="grid gap-3 md:grid-cols-2">
                  <article className="rounded-[18px] border border-line bg-app-bg p-3.5 md:col-span-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                          Programa académico
                        </p>
                        <p className="mt-1 text-[13px] font-bold leading-snug text-ink">
                          {seleccionado?.titulo}
                        </p>
                        <p className="mt-0.5 text-[10.5px] text-muted">
                          {seleccionado?.facultad} · {modalidad || 'Modalidad por elegir'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => irAPaso(0)}
                        className="shrink-0 text-[11px] font-semibold text-brand-purple underline underline-offset-2 hover:text-brand-orange-dark"
                      >
                        Editar
                      </button>
                    </div>
                  </article>

                  <article className="rounded-[18px] border border-line bg-white p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                        Datos personales
                      </p>
                      <button
                        type="button"
                        onClick={() => irAPaso(1)}
                        className="text-[11px] font-semibold text-brand-purple underline underline-offset-2 hover:text-brand-orange-dark"
                      >
                        Editar
                      </button>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      <ResumenFila label="Nombre completo" value={resumen?.nombreCompleto} />
                      <ResumenFila
                        label="Documento"
                        value={
                          resumen
                            ? `${resumen.tipoDocumento} ${resumen.numeroDocumento}`
                            : ''
                        }
                      />
                      <ResumenFila
                        label="Expedición"
                        value={
                          resumen
                            ? `${resumen.fechaExpedicionDocumento} · ${resumen.lugarExpedicion}`
                            : ''
                        }
                      />
                      <ResumenFila
                        label="Nacimiento"
                        value={
                          resumen
                            ? `${resumen.fechaNacimiento} · ${resumen.lugarNacimiento}`
                            : ''
                        }
                      />
                      <ResumenFila label="Sexo biológico" value={resumen?.sexo} />
                      <ResumenFila label="Género" value={resumen?.genero} />
                    </div>
                  </article>

                  <article className="rounded-[18px] border border-line bg-white p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                        Contacto
                      </p>
                      <button
                        type="button"
                        onClick={() => irAPaso(2)}
                        className="text-[11px] font-semibold text-brand-purple underline underline-offset-2 hover:text-brand-orange-dark"
                      >
                        Editar
                      </button>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      <ResumenFila label="Correo electrónico" value={resumen?.correo} />
                      <ResumenFila label="Celular (Colombia)" value={resumen?.celularPrincipal} />
                      <ResumenFila label="Celular adicional" value={resumen?.celularAdicional} />
                      <ResumenFila label="Parentesco" value={resumen?.parentescoContacto} />
                      <ResumenFila label="Dirección" value={resumen?.direccionResidencia} />
                      <ResumenFila label="Ciudad de residencia" value={resumen?.ciudadResidencia} />
                    </div>
                  </article>
                </div>

                <div className="grid gap-2.5">
                  <label
                    htmlFor="requiereHomologacion"
                    className="flex cursor-pointer items-start gap-3 rounded-[16px] bg-lavender p-3.5"
                  >
                    <input
                      id="requiereHomologacion"
                      name="requiereHomologacion"
                      type="checkbox"
                      defaultChecked={values.requiereHomologacion === 'on'}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#3a1a8c]"
                    />
                    <span className="text-[12px] font-semibold leading-snug text-ink">
                      ¿Requiere proceso de homologación?
                    </span>
                  </label>

                  <div>
                    <label
                      htmlFor="consentimiento"
                      className="flex cursor-pointer items-start gap-3 rounded-[16px] border border-line bg-white p-3.5"
                    >
                      <input
                        id="consentimiento"
                        name="consentimiento"
                        type="checkbox"
                        required
                        defaultChecked={values.consentimiento === 'on'}
                        aria-invalid={Boolean(errors.consentimiento) || undefined}
                        aria-describedby="consentimiento-error"
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#3a1a8c]"
                      />
                      <span className="text-[11px] leading-relaxed text-muted">
                        Al enviar este formulario autorizo expresamente y de manera
                        voluntaria a la Uniautónoma para usar y manejar los datos que
                        he suministrado de acuerdo con la{' '}
                        <a
                          href={siteConfig.politicaDatosUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-brand-purple underline underline-offset-2"
                        >
                          política de tratamiento de datos
                        </a>{' '}
                        y acepto los{' '}
                        <a
                          href={siteConfig.terminosUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-brand-purple underline underline-offset-2"
                        >
                          términos y condiciones
                        </a>
                        . *
                      </span>
                    </label>
                    <FieldError id="consentimiento-error" errors={errors.consentimiento} />
                  </div>
                </div>
              </section>
            </div>
          </div>

          {/* Navegación fija de la tarjeta. `w-auto` anula el width:100% de .btn:
              los botones usan su ancho natural y el centro conserva su espacio.
              En sm+ se usa grid de 3 columnas para centrar el texto "Fase X de Y". */}
          <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-line bg-white px-4 py-3 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:px-5">
            <button
              type="button"
              onClick={anterior}
              disabled={step === 0 || isPending}
              className="btn btn-secondary h-[42px] w-auto justify-self-start whitespace-nowrap rounded-[14px] px-4 text-[12.5px] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              Anterior
            </button>

            <span className="hidden whitespace-nowrap text-center text-[10.5px] font-medium text-muted sm:block">
              Fase {step + 1} de {PASOS.length}
            </span>

            {step < PASOS.length - 1 ? (
              <button
                key="boton-siguiente"
                type="button"
                onClick={siguiente}
                className="btn btn-primary h-[42px] w-auto justify-self-end whitespace-nowrap rounded-[14px] px-5 text-[12.5px]"
              >
                Siguiente
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            ) : (
              <button
                key="boton-enviar"
                type="submit"
                disabled={isPending}
                className="btn btn-primary h-[42px] w-auto justify-self-end whitespace-nowrap rounded-[14px] px-5 text-[12.5px] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isPending ? (
                  'Enviando…'
                ) : (
                  <>
                    <Send size={15} aria-hidden="true" />
                    Enviar Información
                  </>
                )}
              </button>
            )}
          </footer>
        </div>
      </form>
    </div>
  );
}
