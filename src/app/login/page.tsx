import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, UserPlus } from 'lucide-react';
import Quimerito from '@/components/ui/Quimerito';
import UniversityMark from '@/components/ui/UniversityMark';
import { InstallAppLink } from '@/components/pwa/PwaInstall';
import { getCurrentUser, rutaInicioPorRoles } from '@/lib/auth';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Iniciar sesión',
};

type LoginPageProps = {
  searchParams: Promise<{ error?: string | string[]; redirect?: string; modo?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const user = await getCurrentUser();
  if (user) redirect(rutaInicioPorRoles(user.roles));

  const params = await searchParams;
  const hasOAuthError =
    params.error === 'oauth_failed' ||
    params.error === 'token_exchange' ||
    params.error === 'invalid_state' ||
    params.error === 'invalid_callback';
  const aspiranteError = params.error === 'aspirante_invalido' || params.error === 'rate';
  const redirectPath =
    typeof params.redirect === 'string' &&
    params.redirect.startsWith('/') &&
    !params.redirect.startsWith('//')
      ? params.redirect
      : '/';

  const inputClass =
    'form-input mt-2 border-[#3a1a8c]/25 text-ink placeholder:text-muted/70 focus:border-brand-orange focus:outline-none focus:ring-2 focus:ring-brand-orange/30';

  return (
    <main className="min-h-dvh overflow-hidden bg-white lg:grid lg:grid-cols-2 lg:bg-app-bg">
      <div className="px-3 pt-3 lg:p-0">
        <section className="hero-gradient relative overflow-hidden rounded-t-[26px] rounded-b-[34px] px-5 pb-32 pt-5 text-white lg:flex lg:min-h-dvh lg:flex-col lg:justify-between lg:rounded-none lg:px-14 lg:pb-14 lg:pt-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/[0.06]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -left-16 h-44 w-44 rounded-full bg-white/[0.04]"
          />
          <div className="relative flex items-start justify-between gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-brand-orange text-[20px] font-bold leading-none text-white shadow-[0_8px_20px_rgba(242,84,45,0.42)] lg:h-14 lg:w-14 lg:text-[23px]">
              MiU
            </span>
            <UniversityMark className="w-[112px] lg:w-[150px]" priority />
          </div>
          <div className="lg:my-auto">
            <h1 className="relative mt-8 text-[28px] font-bold leading-[1.12] tracking-[-0.03em] lg:mt-0 lg:text-[42px]">
              Mi Uniautónoma
            </h1>
            <p className="relative mt-1 text-[13px] font-medium text-white/90 lg:text-[16px]">
              La U, en tu bolsillo.
            </p>
            <p className="relative mt-4 max-w-[255px] text-[12.5px] leading-[1.55] text-white/75 lg:mt-6 lg:max-w-[420px] lg:text-[15px]">
              Inscripciones, servicios y bienestar en una sola experiencia.
            </p>
          </div>
          <p className="relative hidden text-[11.5px] font-medium uppercase tracking-[0.14em] text-white/45 lg:block">
            Universidad Autónoma del Cauca
          </p>
          <Quimerito
            variant="estudio"
            priority
            float
            className="absolute bottom-8 right-1 z-0 hidden w-[360px] drop-shadow-[0_14px_26px_rgba(20,8,60,0.35)] lg:block"
            sizes="350px"
          />
        </section>
      </div>

      <div className="relative z-10 -mt-24 px-6 lg:static lg:mx-auto lg:my-auto lg:mt-0 lg:w-full lg:max-w-[520px] lg:px-8 lg:py-12">
        <div className="card relative overflow-hidden rounded-[24px] border border-[#3a1a8c]/10 px-5 pb-6 pt-7 shadow-[0_18px_40px_-12px_rgba(58,26,140,0.28)]">
          {hasOAuthError && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-brand-orange/40 bg-brand-orange/10 p-3 text-sm text-brand-orange-dark"
            >
              <strong>Error de autenticación:</strong>{' '}
              {params.error === 'oauth_failed' && 'No se pudo completar el ingreso con Google.'}
              {params.error === 'token_exchange' && 'Error intercambiando credenciales.'}
              {params.error === 'invalid_state' && 'Sesión de autenticación expirada o inválida.'}
              {params.error === 'invalid_callback' && 'Respuesta de autenticación inválida.'}
              <br />
              <a
                href="/login"
                className="mt-1 inline-block font-semibold text-[#3a1a8c] underline underline-offset-2 hover:text-brand-orange"
              >
                Intentar de nuevo
              </a>
            </div>
          )}

          {/* Unirme a esta familia */}
          <section
            aria-labelledby="unirme-familia-title"
            className="rounded-[18px] bg-peach p-4 ring-1 ring-brand-orange/15"
          >
            <span className="pill bg-white text-brand-orange-dark">Registro de aspirantes</span>
            <h2
              id="unirme-familia-title"
              className="mt-2 text-[17px] font-bold leading-tight tracking-[-0.01em] text-ink"
            >
              ¿Quieres ser parte de esta familia?
            </h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              Realiza tu inscripción como aspirante a la Universidad Autónoma del Cauca.
            </p>
            <Link
              href="/admision"
              className="btn btn-primary mt-3 w-full justify-center text-[13px]"
            >
              <UserPlus size={16} aria-hidden="true" />
              Unirme a esta familia
            </Link>
          </section>

          <div className="my-5 flex items-center gap-3 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#3a1a8c]/60">
            <span className="h-px flex-1 bg-[#3a1a8c]/15" />o ingresa si ya tienes
            acceso{' '}
            <span className="h-px flex-1 bg-[#3a1a8c]/15" />
          </div>

          {/* Google OAuth institucional */}
          <form action="/api/auth/login" method="GET">
            <input type="hidden" name="redirect" value={redirectPath} />
            <button
              type="submit"
              className="btn h-auto min-h-[46px] w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-[14px] bg-[#3a1a8c] py-2.5 text-[12.5px] font-semibold text-white shadow-[0_8px_20px_rgba(58,26,140,0.28)] transition-colors hover:bg-brand-orange hover:shadow-[0_8px_20px_rgba(242,84,45,0.42)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50 focus-visible:ring-offset-2"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Continuar con Google
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#3a1a8c]/60">
            <span className="h-px flex-1 bg-[#3a1a8c]/15" />
            Aspirante Uniautónoma
            <span className="h-px flex-1 bg-[#3a1a8c]/15" />
          </div>

          {/* Credenciales asignadas por la Universidad */}
          <form
            id="aspirante"
            action="/api/auth/aspirante/login"
            method="post"
            className="space-y-3"
          >
            <input type="hidden" name="redirect" value={redirectPath} />
            <div>
              <label
                htmlFor="aspirante-email"
                className="text-[11.5px] font-semibold text-[#3a1a8c]"
              >
                Correo electrónico
              </label>
              <input
                id="aspirante-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                placeholder="tu-correo@ejemplo.com"
                aria-invalid={aspiranteError || undefined}
                className={cn(inputClass, aspiranteError && 'border-brand-orange')}
              />
            </div>
            <div>
              <label
                htmlFor="aspirante-password"
                className="text-[11.5px] font-semibold text-[#3a1a8c]"
              >
                Contraseña
              </label>
              <input
                id="aspirante-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="Contraseña asignada"
                aria-invalid={aspiranteError || undefined}
                aria-describedby={aspiranteError ? 'aspirante-error' : 'aspirante-help'}
                className={cn(inputClass, aspiranteError && 'border-brand-orange')}
              />
            </div>

            {aspiranteError && (
              <p
                id="aspirante-error"
                role="alert"
                className="text-[11.5px] font-medium text-brand-orange-dark"
              >
                {params.error === 'rate'
                  ? 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.'
                  : 'Correo o contraseña incorrectos, o la cuenta no está activa.'}
              </p>
            )}

            <p id="aspirante-help" className="text-[10.5px] leading-relaxed text-muted">
              Acceso para aspirantes con correo y contraseña asignados por la Universidad.
            </p>

            <button
              type="submit"
              className="btn btn-outline w-full border-[#3a1a8c] text-[#3a1a8c] transition-colors hover:border-brand-orange hover:bg-brand-orange/10 hover:text-brand-orange-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/40"
            >
              Ingresar como aspirante
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </form>

          <p className="mt-4 text-center text-[10.5px] leading-[1.6] text-muted">
            Al continuar aceptas el{' '}
            <span className="font-medium text-[#3a1a8c]">aviso de privacidad</span> y el
            tratamiento de tus datos personales.
          </p>
        </div>

        <div className="mt-4 flex justify-center">
          <InstallAppLink />
        </div>

        <div className="px-1 pb-8 pt-4 text-center lg:px-6">
          <p className="text-[10.5px] text-muted">
            Una experiencia segura, simple y centrada en ti.
          </p>
          <p className="mt-1.5 text-[10px] font-medium text-[#3a1a8c]/70">
            Autenticación institucional vía Google Workspace
          </p>
        </div>
      </div>
    </main>
  );
}
