import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, HelpCircle, Star } from "lucide-react";
import { siteConfig } from "@/lib/links";

export const metadata: Metadata = {
  title: "Evaluación Docente",
};

export default function EvaluacionPage() {
  return (
    <div className="screen lg:pb-10">
      <div className="lg:mx-auto lg:max-w-2xl">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[25px] font-bold leading-tight tracking-[-0.02em] text-ink">
            Evaluación Docente
          </h1>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Tu opinión mejora la Universidad.
          </p>
        </div>
        <span
          aria-hidden="true"
          className="round-btn pointer-events-none text-muted"
        >
          <HelpCircle size={18} />
        </span>
      </header>

      <section className="hero-gradient relative mt-5 overflow-hidden rounded-[22px] p-5 text-white shadow-[0_16px_34px_rgba(59,30,138,0.22)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-white/[0.07]"
        />
        <span className="pill bg-peach-strong text-brand-orange-dark">
          Ventana por confirmar
        </span>
        <h2 className="relative mt-3 text-[22px] font-bold leading-[1.18] tracking-[-0.015em]">
          Evalúa a tus docentes
        </h2>
        <p className="relative mt-2 max-w-[280px] text-[12px] leading-[1.6] text-white/80">
          Ingresa a Evadocente y completa la evaluación del periodo. La ventana
          oficial y la plataforma definitiva se confirmarán con la Universidad.
        </p>
        <a
          href={siteConfig.evadocenteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary relative mt-4"
        >
          Abrir Evadocente
          <ExternalLink size={15} aria-hidden="true" />
        </a>
        <p className="relative mt-3 flex items-start gap-2 text-[10.5px] leading-[1.5] text-white/65">
          <Star
            size={12}
            className="mt-0.5 shrink-0"
            fill="currentColor"
            aria-hidden="true"
          />
          Evadocente es un servicio independiente con credenciales propias.
        </p>
      </section>

      <section className="card mt-4 p-4">
        <h2 className="text-[13px] font-semibold text-ink">Cómo funciona</h2>
        <p className="mt-2.5 text-[11.5px] leading-[1.6] text-muted">
          La app abre el sistema oficial Evadocente. No almacena respuestas ni
          comentarios: la evaluación se completa y se guarda únicamente en la
          plataforma de la Universidad.
        </p>
        <p className="mt-2.5 text-[11.5px] leading-[1.6] text-muted">
          Evadocente maneja credenciales propias. Si el acceso falla desde la
          app, puedes abrirlo directamente en el navegador.
        </p>
      </section>

      <Link href="/" className="btn btn-secondary mt-5">
        Volver a Hoy
      </Link>
      </div>
    </div>
  );
}
