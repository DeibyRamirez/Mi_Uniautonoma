"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  ExternalLink,
  LifeBuoy,
  MessagesSquare,
  Search,
} from "lucide-react";
import Quimerito from "@/components/ui/Quimerito";
import { siteConfig } from "@/lib/links";
import { cn } from "@/lib/utils";

type TabId = "activos" | "historial";

const TABS: Array<{ id: TabId; label: string }> = [
  { id: "activos", label: "Activos" },
  { id: "historial", label: "Historial" },
];

export default function TramitesView() {
  const [tab, setTab] = useState<TabId>("activos");

  return (
    <div className="screen lg:pb-10">
      <div className="lg:mx-auto lg:max-w-2xl">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em] text-ink">
            Trámites
          </h1>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Solicita y sigue el estado.
          </p>
        </div>
        <span
          aria-hidden="true"
          className="round-btn pointer-events-none text-muted"
        >
          <Search size={17} />
        </span>
      </header>

      <div
        role="tablist"
        aria-label="Filtrar trámites"
        className="mt-4 grid grid-cols-2 rounded-[16px] bg-lavender p-1"
      >
        {TABS.map((item) => {
          const isActive = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setTab(item.id)}
              className={cn(
                "h-9 rounded-[12px] text-[12px] font-semibold transition",
                isActive
                  ? "bg-white text-brand-purple shadow-[0_4px_10px_rgba(59,30,138,0.08)]"
                  : "text-muted",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "activos" ? (
        <div className="mt-4 space-y-3">
          <a
            href={siteConfig.novaPqrsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="card card-interactive card-interactive--hint flex items-center gap-3 rounded-[18px] p-4"
          >
            <span className="icon-tile h-10 w-10 rounded-[12px]">
              <MessagesSquare size={18} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold leading-tight text-ink">
                PQRS
              </span>
              <span className="mt-1 block text-[11px] leading-snug text-muted">
                Radica y consulta en NOVA
              </span>
            </span>
            <span className="flex flex-col items-end gap-2">
              <span className="pill pill-lavender">NOVA</span>
              <ExternalLink
                size={13}
                className="text-muted"
                aria-hidden="true"
              />
            </span>
          </a>

          <a
            href={siteConfig.novaHelpdeskUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="card card-interactive card-interactive--hint flex items-center gap-3 rounded-[18px] p-4"
          >
            <span className="icon-tile h-10 w-10 rounded-[12px]">
              <LifeBuoy size={18} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold leading-tight text-ink">
                Mesa de ayuda
              </span>
              <span className="mt-1 block text-[11px] leading-snug text-muted">
                Soporte técnico y académico
              </span>
            </span>
            <span className="flex flex-col items-end gap-2">
              <span className="pill pill-peach">Soporte</span>
              <ExternalLink
                size={13}
                className="text-muted"
                aria-hidden="true"
              />
            </span>
          </a>

          <div className="card flex items-start gap-3 rounded-[18px] p-4">
            <span className="icon-tile h-10 w-10 rounded-[12px] bg-peach text-brand-orange">
              <Clock size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold leading-tight text-ink">
                Seguimiento de solicitudes
              </p>
              <p className="mt-1 text-[11px] leading-[1.5] text-muted">
                El estado de constancias, certificados y PQRS se mostrará aquí
                cuando TI entregue la API a medida de NOVA.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="card mt-4 flex flex-col items-center rounded-[18px] px-6 py-7 text-center">
          <Quimerito
            variant="descanso"
            className="w-[124px] drop-shadow-[0_10px_20px_rgba(59,30,138,0.14)]"
            sizes="124px"
          />
          <p className="mt-3 text-[13.5px] font-semibold text-ink">
            Aún no hay historial para mostrar
          </p>
          <p className="mt-1.5 max-w-[260px] text-[11.5px] leading-[1.55] text-muted">
            Cuando la API de NOVA esté habilitada podrás consultar aquí el
            estado de tus trámites. Por ahora, radícalos y consúltalos en NOVA.
          </p>
        </div>
      )}

      <a
        href={siteConfig.novaPqrsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-primary mt-5"
      >
        Nueva solicitud
        <ArrowUpRight size={16} aria-hidden="true" />
      </a>
      <Link href="/" className="btn btn-secondary mt-3">
        Volver a Hoy
      </Link>

      <p className="mt-5 px-4 text-center text-[10.5px] leading-[1.6] text-muted">
        Las solicitudes se gestionan en NOVA. El seguimiento automático se
        habilita con la API de NOVA.
      </p>
      </div>
    </div>
  );
}
