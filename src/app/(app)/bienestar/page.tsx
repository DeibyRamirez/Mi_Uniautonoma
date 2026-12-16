import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Heart, HeartHandshake } from "lucide-react";
import { siteConfig } from "@/lib/links";

export const metadata: Metadata = {
  title: "Bienestar",
};

export default function BienestarPage() {
  return (
    <div className="screen lg:pb-10">
      <div className="lg:mx-auto lg:max-w-2xl">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em] text-ink">
            Bienestar
          </h1>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Acompañamiento y vida universitaria.
          </p>
        </div>
        <span
          aria-hidden="true"
          className="round-btn pointer-events-none text-muted"
        >
          <Heart size={17} />
        </span>
      </header>

      <section className="card mt-5 rounded-[22px] px-5 pb-5 pt-6 text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-[22px] bg-peach text-brand-orange">
          <HeartHandshake size={28} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-[17px] font-bold tracking-[-0.01em] text-ink">
          Módulo en preparación
        </h2>
        <p className="mx-auto mt-2 max-w-[280px] text-[12px] leading-[1.65] text-muted">
          Los servicios de Bienestar se integrarán en una siguiente fase.
          Mientras tanto, puedes consultar la información institucional en el
          portal de la Universidad.
        </p>
        <a
          href={siteConfig.portalServicesUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary mt-5"
        >
          Ver servicios en el portal
          <ArrowUpRight size={15} aria-hidden="true" />
        </a>
        <Link href="/" className="btn btn-secondary mt-3">
          Volver a Hoy
        </Link>
      </section>

      <p className="mt-5 px-4 text-center text-[10.5px] leading-[1.6] text-muted">
        Si necesitas apoyo inmediato, comunícate con Bienestar Institucional o
        con la Mesa de ayuda de la Universidad.
      </p>
      </div>
    </div>
  );
}
