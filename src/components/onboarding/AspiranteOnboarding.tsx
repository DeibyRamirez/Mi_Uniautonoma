'use client';

import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  KeyRound,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import Quimerito from '@/components/ui/Quimerito';
import { cn } from '@/lib/utils';
import { completarOnboardingAspirante } from '@/app/(app)/onboarding-actions';

interface OnboardingSlide {
  eyebrow: string;
  title: string;
  description: string;
  icon: LucideIcon;
  bullets?: string[];
}

const SLIDES: OnboardingSlide[] = [
  {
    eyebrow: 'Bienvenida',
    title: '¿Quieres ser parte de esta familia?',
    description:
      'En Mi Uniautónoma te acompañamos en tu proceso de inscripción. Te mostramos paso a paso cómo hacerlo.',
    icon: Sparkles,
    bullets: [
      'Diligencia tus datos personales y de contacto.',
      'Marca si requieres proceso de homologación.',
      'Recibe tu número de radicado al finalizar.',
    ],
  },
  {
    eyebrow: 'Paso 1',
    title: 'Completa tu inscripción',
    description:
      'Ingresa al formulario público de inscripción y diligencia tus datos personales, de identificación, nacimiento y contacto.',
    icon: ClipboardList,
    bullets: [
      'Ten a mano tu documento de identidad.',
      'Usa un correo electrónico activo.',
      'Revisa que tu teléfono de emergencia sea correcto.',
    ],
  },
  {
    eyebrow: 'Paso 2',
    title: 'Envía y guarda tu radicado',
    description:
      'Al enviar el formulario recibirás un número de radicado. Guárdalo: es tu referencia para cualquier consulta sobre tu proceso.',
    icon: CheckCircle2,
    bullets: [
      'Verifica tus datos antes de enviar.',
      'Autoriza el tratamiento de tus datos personales.',
      'Guarda el número de radicado que te mostramos.',
    ],
  },
  {
    eyebrow: 'Paso 3',
    title: 'Recibe tus credenciales',
    description:
      'La Universidad revisará tu inscripción. Si tu proceso avanza, te asignará correo y contraseña para ingresar como Aspirante Uniautónoma.',
    icon: KeyRound,
    bullets: [
      'Atento a tu correo electrónico.',
      'Con tus credenciales podrás ingresar a la app.',
      'Desde aquí podrás continuar tu proceso.',
    ],
  },
];

export default function AspiranteOnboarding({ autoOpen }: { autoOpen: boolean }) {
  const [open, setOpen] = useState(autoOpen);
  const [step, setStep] = useState(0);
  const [visto, setVisto] = useState(!autoOpen);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const slides = SLIDES;
  const total = slides.length;
  const current = slides[step];
  const Icon = current.icon;

  const finalizar = useCallback(() => {
    setOpen(false);
    if (!visto) {
      setVisto(true);
      // Persistencia por cuenta (una sola vez automática; el botón queda para reabrir).
      void completarOnboardingAspirante();
    }
  }, [visto]);

  // Bloqueo de scroll, foco inicial y cierre con Escape (a nivel de documento,
  // porque al cambiar de paso el botón enfocado se vuelve a montar).
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 50);
    const onDocumentKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        finalizar();
      }
    };
    document.addEventListener('keydown', onDocumentKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onDocumentKeyDown);
    };
  }, [open, finalizar]);

  // Escape cierra y Tab permanece dentro del diálogo.
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      finalizar();
      return;
    }
    if (event.key !== 'Tab' || !dialogRef.current) return;
    const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      {/* Widget persistente: siempre permite reabrir la guía */}
      <button
        type="button"
        onClick={() => {
          setStep(0);
          setOpen(true);
        }}
        className="mt-4 flex w-full items-center gap-3 rounded-[20px] bg-peach p-3.5 text-left transition active:scale-[0.995]"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-brand-orange shadow-sm">
          <Sparkles size={17} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold leading-tight text-ink">
            Guía de inscripción
          </span>
          <span className="mt-0.5 block text-[10.5px] leading-snug text-muted">
            Aprende paso a paso cómo hacer parte de la familia
          </span>
        </span>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-brand-purple">
          <ArrowRight size={15} aria-hidden="true" />
        </span>
      </button>

      {open && (
        <div
          className="miu-onboarding-backdrop fixed inset-0 z-[60] flex items-end justify-center bg-[#1a0f3d]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) finalizar();
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="onboarding-title"
            aria-describedby="onboarding-description"
            onKeyDown={onKeyDown}
            className="miu-onboarding-sheet relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-white shadow-[0_24px_60px_rgba(20,8,60,0.4)] sm:rounded-[28px]"
          >
            {/* Cabecera visual animada */}
            <div className="hero-gradient relative overflow-hidden px-5 pb-6 pt-5 text-white">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-white/[0.07]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-12 -left-8 h-32 w-32 rounded-full bg-white/[0.05]"
              />
              <div className="relative flex items-center justify-between">
                <span className="pill bg-white/15 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/90">
                  {current.eyebrow}
                </span>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={finalizar}
                  aria-label="Cerrar guía de inscripción"
                  className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <div
                key={`icon-${step}`}
                className="miu-onboarding-icon relative mt-5 grid h-14 w-14 place-items-center rounded-[18px] bg-white text-brand-purple shadow-[0_10px_24px_rgba(20,8,60,0.25)]"
              >
                <Icon size={26} strokeWidth={2} aria-hidden="true" />
              </div>

              {step === 0 ? (
                <Quimerito
                  variant="inscripcion"
                  priority
                  className="pointer-events-none absolute -bottom-2 right-2 w-[108px] drop-shadow-[0_12px_24px_rgba(20,8,60,0.35)]"
                  sizes="108px"
                />
              ) : null}

              <h2
                id="onboarding-title"
                key={`title-${step}`}
                className={cn(
                  'miu-onboarding-step relative mt-4 text-[22px] font-bold leading-[1.15] tracking-[-0.015em]',
                  step === 0 && 'max-w-[248px]',
                )}
              >
                {current.title}
              </h2>
            </div>

            <div key={`body-${step}`} className="miu-onboarding-step px-5 pb-5 pt-4">
              <p id="onboarding-description" className="text-[12.5px] leading-relaxed text-muted">
                {current.description}
              </p>

              {current.bullets && (
                <ul className="mt-4 space-y-2.5">
                  {current.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-2.5 text-[12px] leading-snug text-ink"
                    >
                      <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-lavender-strong text-brand-purple">
                        <CheckCircle2 size={11} aria-hidden="true" />
                      </span>
                      {bullet}
                    </li>
                  ))}
                </ul>
              )}

              {/* Indicadores de progreso */}
              <div
                className="mt-5 flex items-center gap-2"
                role="tablist"
                aria-label="Pasos de la guía"
              >
                {slides.map((slide, index) => (
                  <button
                    key={slide.title}
                    type="button"
                    role="tab"
                    aria-selected={index === step}
                    aria-label={`Ir al paso ${index + 1}: ${slide.title}`}
                    onClick={() => setStep(index)}
                    className={cn(
                      'h-1.5 rounded-full transition-all duration-300',
                      index === step
                        ? 'w-7 bg-brand-orange'
                        : 'w-1.5 bg-[#3a1a8c]/20 hover:bg-[#3a1a8c]/35',
                    )}
                  />
                ))}
                <span className="ml-auto text-[10.5px] font-semibold text-muted">
                  {step + 1} / {total}
                </span>
              </div>

              {/* Acciones */}
              <div className="mt-5 flex flex-col gap-2">
                {step === 0 ? (
                  <>
                    <Link
                      href="/admision"
                      onClick={finalizar}
                      className="btn btn-primary h-[46px] w-full justify-center rounded-[14px] text-[13px]"
                    >
                      Sí, quiero inscribirme
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="btn btn-secondary h-[44px] w-full justify-center rounded-[14px] text-[12.5px]"
                    >
                      Ver cómo funciona
                      <ChevronRight size={15} aria-hidden="true" />
                    </button>
                  </>
                ) : step < total - 1 ? (
                  <>
                    <Link
                      href="/admision"
                      onClick={finalizar}
                      className="btn btn-primary h-[46px] w-full justify-center rounded-[14px] text-[13px]"
                    >
                      Ir al formulario de inscripción
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setStep((s) => Math.max(0, s - 1))}
                        className="btn btn-secondary h-[42px] flex-1 justify-center rounded-[14px] text-[12.5px]"
                      >
                        <ChevronLeft size={15} aria-hidden="true" />
                        Anterior
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep((s) => Math.min(total - 1, s + 1))}
                        className="btn btn-secondary h-[42px] flex-1 justify-center rounded-[14px] text-[12.5px]"
                      >
                        Siguiente
                        <ChevronRight size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <Link
                      href="/admision"
                      onClick={finalizar}
                      className="btn btn-primary h-[46px] w-full justify-center rounded-[14px] text-[13px]"
                    >
                      Comenzar mi inscripción
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setStep((s) => Math.max(0, s - 1))}
                      className="btn btn-secondary h-[42px] w-full justify-center rounded-[14px] text-[12.5px]"
                    >
                      <ChevronLeft size={15} aria-hidden="true" />
                      Anterior
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
