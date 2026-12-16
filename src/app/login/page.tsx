import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import UniversityMark from "@/components/ui/UniversityMark";
import { InstallAppLink } from "@/components/pwa/PwaInstall";
import { getCurrentUser } from "@/lib/auth";
import { DEMO_EMAIL } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Iniciar sesión",
};

type LoginPageProps = {
  searchParams: Promise<{ error?: string | string[] }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const user = await getCurrentUser();
  if (user) redirect("/");

  const params = await searchParams;
  const hasEmailError = params.error === "email";

  return (
    <main className="min-h-dvh overflow-hidden bg-white">
      <div className="px-3 pt-3">
        <section className="hero-gradient relative overflow-hidden rounded-t-[26px] rounded-b-[34px] px-5 pb-32 pt-5 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/[0.06]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -left-16 h-44 w-44 rounded-full bg-white/[0.04]"
          />
          <div className="relative flex items-start justify-between gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-brand-orange text-[20px] font-bold leading-none text-white shadow-[0_8px_20px_rgba(242,84,45,0.42)]">
              Mu
            </span>
            <UniversityMark className="w-[112px]" priority />
          </div>
          <h1 className="relative mt-8 text-[28px] font-bold leading-[1.12] tracking-[-0.03em]">
            Mi Uniautónoma
          </h1>
          <p className="relative mt-1 text-[13px] font-medium text-white/90">
            La U, en tu bolsillo.
          </p>
          <p className="relative mt-4 max-w-[255px] text-[12.5px] leading-[1.55] text-white/75">
            Carnet, horario, servicios y bienestar en una sola experiencia.
          </p>
        </section>

        <div className="relative z-10 -mt-24 px-3">
          <div className="card rounded-[24px] px-5 pb-6 pt-6">
            <form action="/api/auth/login" method="post">
              <label
                htmlFor="email"
                className="text-[11.5px] font-semibold text-ink"
              >
                Correo institucional
              </label>
              <input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                required
                defaultValue={DEMO_EMAIL}
                placeholder="nombre@uniautonoma.edu.co"
                aria-invalid={hasEmailError || undefined}
                aria-describedby={hasEmailError ? "email-error" : "email-help"}
                className={cn(
                  "form-input mt-2",
                  hasEmailError && "border-brand-orange",
                )}
              />
              {hasEmailError ? (
                <p
                  id="email-error"
                  role="alert"
                  className="mt-2 text-[11.5px] font-medium text-brand-orange-dark"
                >
                  Escribe un correo que termine en @uniautonoma.edu.co.
                </p>
              ) : null}
              <p
                id="email-help"
                className="mt-2 text-[10.5px] leading-relaxed text-muted"
              >
                Acceso de demostración: sin contraseña. El ingreso institucional
                con NOVA se habilita con TI.
              </p>

              <button type="submit" className="btn btn-primary mt-4">
                Entrar
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </form>

            <div className="my-4 flex items-center gap-3 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted/80">
              <span className="h-px flex-1 bg-line" />o
              <span className="h-px flex-1 bg-line" />
            </div>

            <button
              type="button"
              disabled
              title="Se habilita cuando TI conecte el acceso con NOVA / Google"
              className="btn btn-secondary h-auto min-h-[46px] w-full cursor-not-allowed flex-wrap gap-x-2 gap-y-1 py-2.5 text-[12.5px] text-muted"
            >
              <span className="grid h-5 w-5 place-items-center rounded-full bg-lavender-strong text-[11px] font-bold text-brand-purple">
                G
              </span>
              Continuar con Google
              <span className="pill pill-lavender px-2 py-0.5 text-[8.5px] tracking-[0.06em]">
                Próximamente
              </span>
            </button>

            <p className="mt-4 text-center text-[10.5px] leading-[1.6] text-muted">
              Solo estudiantes activos de la Uniautónoma.
              <br />
              Al continuar aceptas el aviso de privacidad.
            </p>
          </div>

          <div className="mt-4 flex justify-center">
            <InstallAppLink />
          </div>

          <div className="px-6 pb-8 pt-4 text-center">
            <p className="text-[10.5px] text-muted">
              Una experiencia segura, simple y centrada en ti.
            </p>
            <p className="mt-1.5 text-[10px] font-medium text-muted/70">
              Modo demostración · sin datos académicos reales
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
