import type { Metadata } from "next";
import Link from "next/link";
import { Info, MoreHorizontal } from "lucide-react";
import Quimerito from "@/components/ui/Quimerito";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Carnet digital",
};

/**
 * Módulo de carnet digital. Por ahora se muestra como próximamente: la
 * Universidad está definiendo el sistema que gestionará el carnet oficial.
 */
export default async function CarnetPage() {
  await requireUser();

  return (
    <div className="screen screen-pad-bottom pb-8 lg:pb-12">
      <div className="lg:mx-auto lg:max-w-3xl">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-[25px] font-bold leading-tight tracking-[-0.02em] text-ink">
              Carnet digital
            </h1>
            <p className="mt-0.5 text-[11.5px] text-muted">
              Identificación institucional
            </p>
          </div>
          <span
            aria-hidden="true"
            className="round-btn pointer-events-none text-muted"
          >
            <MoreHorizontal size={18} />
          </span>
        </header>

        <section className="hero-gradient relative mt-5 overflow-hidden rounded-[24px] p-5 text-white shadow-[0_16px_34px_rgba(59,30,138,0.22)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-white/[0.07]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-14 h-44 w-44 rounded-full bg-white/[0.05]"
          />

          <div className="relative flex items-center gap-3 sm:gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-white/65">
                Carnet oficial
              </p>
              <h2 className="mt-1 text-[19px] font-bold leading-[1.2] tracking-[-0.01em] sm:text-[21px]">
                Carnet digital próximamente
              </h2>
              <p className="mt-1 text-[11.5px] leading-snug text-white/75">
                Quimerito te acompañará cuando tu carnet esté listo.
              </p>
              <span className="pill pill-white mt-2">En preparación</span>
            </div>
            <Quimerito
              variant="carnet"
              priority
              float
              className="-my-3 -mr-2 w-[116px] shrink-0 drop-shadow-[0_14px_26px_rgba(20,8,60,0.38)] sm:w-[148px] lg:w-[170px]"
              sizes="(max-width: 640px) 116px, 170px"
            />
          </div>

          <div className="relative mt-4 rounded-[18px] bg-white/[0.09] p-3.5 text-[12px] leading-[1.6] text-white/85 ring-1 ring-white/10">
            Estamos trabajando para integrar tu carnet digital en Mi
            Uniautónoma. Por ahora este módulo no está disponible.
          </div>
        </section>

        <div className="mt-3 flex items-start gap-2.5 rounded-[18px] bg-lavender px-3.5 py-3.5 text-[11.5px] leading-[1.55] text-muted">
          <Info
            size={15}
            className="mt-0.5 shrink-0 text-brand-purple"
            aria-hidden="true"
          />
          <p>
            <strong className="font-semibold text-ink">Muy pronto:</strong> la
            Universidad definirá el sistema oficial para tu carnet y te
            informaremos por los canales oficiales.
          </p>
        </div>

        <Link href="/" className="btn btn-secondary mt-5">
          Volver a Hoy
        </Link>
      </div>
    </div>
  );
}
