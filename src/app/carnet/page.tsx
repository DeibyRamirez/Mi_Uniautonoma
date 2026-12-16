import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, IdCard, Info, MoreHorizontal } from "lucide-react";
import UniversityMark from "@/components/ui/UniversityMark";
import { requireUser } from "@/lib/auth";
import { siteConfig } from "@/lib/links";

export const metadata: Metadata = {
  title: "Carnet digital",
};

const STEPS = [
  "Toca “Abrir mi carnet en DataSAE”.",
  "Inicia sesión con tus credenciales institucionales.",
  "Entra al módulo Carnet y preséntalo al personal autorizado.",
];

/**
 * Puente al carnet oficial que vive en DataSAE. La PWA no genera un carnet
 * propio, ni foto, ni QR: el proveedor de DataSAE no expone esos datos por API.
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

        <div className="relative flex items-center gap-4">
          <span className="grid h-[82px] w-[66px] shrink-0 place-items-center rounded-[16px] bg-white text-brand-purple shadow-[0_10px_24px_rgba(20,8,60,0.25)]">
            <IdCard size={30} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-white/65">
              Carnet oficial
            </p>
            <h2 className="mt-1 text-[18px] font-bold leading-[1.2] tracking-[-0.01em]">
              Tu carnet está en DataSAE
            </h2>
            <span className="pill pill-white mt-2">Gestionado por DataSAE</span>
          </div>
        </div>

        <div className="relative mt-5 rounded-[18px] bg-white/[0.09] p-3.5 text-[12px] leading-[1.6] text-white/85 ring-1 ring-white/10">
          DataSAE es el sistema oficial del carnet y de la foto del estudiante.
          Mi Uniautónoma no almacena tu foto ni genera un carnet propio.
        </div>

        <div className="relative mt-5 flex justify-center">
          <UniversityMark className="w-[104px]" />
        </div>
      </section>

      <a
        href={siteConfig.datasaeCarnetUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-primary mt-4"
      >
        Abrir mi carnet en DataSAE
        <ArrowUpRight size={16} aria-hidden="true" />
      </a>

      <section className="card mt-4 p-4">
        <h2 className="text-[13px] font-semibold text-ink">Cómo consultarlo</h2>
        <ol className="mt-3 space-y-3">
          {STEPS.map((step, index) => (
            <li key={step} className="flex items-start gap-3">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lavender-strong text-[11px] font-bold text-brand-purple">
                {index + 1}
              </span>
              <span className="pt-0.5 text-[12px] leading-[1.5] text-muted">
                {step}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-3 flex items-start gap-2.5 rounded-[18px] bg-lavender px-3.5 py-3.5 text-[11.5px] leading-[1.55] text-muted">
        <Info
          size={15}
          className="mt-0.5 shrink-0 text-brand-purple"
          aria-hidden="true"
        />
        <p>
          <strong className="font-semibold text-ink">
            Para el torniquete necesitas tu carnet físico:
          </strong>{" "}
          el control de acceso usa RFID y no tiene lector QR. El carnet en
          pantalla sirve para validación visual en portería, biblioteca o
          laboratorios según lo autorice la Universidad.
        </p>
      </div>

      <Link href="/" className="btn btn-secondary mt-5">
        Volver a Hoy
      </Link>
      </div>
    </div>
  );
}
