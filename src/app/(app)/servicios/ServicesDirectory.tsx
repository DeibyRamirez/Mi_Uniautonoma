"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CircleDollarSign,
  GraduationCap,
  Library,
  Mail,
  MessagesSquare,
  Search,
  Sparkles,
  Star,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type TabId = "todos" | "bienestar";

interface DirectoryItem {
  id: string;
  name: string;
  description: string;
  icon: LucideIcon;
  href?: string;
  soon?: boolean;
  tabs: TabId[];
}

const ITEMS: DirectoryItem[] = [
  {
    id: "moodle",
    name: "Moodle",
    description: "Cursos y tareas",
    icon: BookOpen,
    href: "/servicio/moodle",
    tabs: ["todos"],
  },
  {
    id: "autoservicio",
    name: "Autoservicio",
    description: "Notas y horario · DataSAE",
    icon: GraduationCap,
    href: "/servicio/datasae",
    tabs: ["todos"],
  },
  {
    id: "nova",
    name: "NOVA",
    description:
      "Sistema PQRS — Peticiones, Quejas, Reclamos y Sugerencias",
    icon: MessagesSquare,
    href: "/servicio/nova",
    tabs: ["todos"],
  },
  {
    id: "biblioteca",
    name: "Biblioteca",
    description: "Catálogo y préstamos",
    icon: Library,
    href: "/servicio/biblioteca",
    tabs: ["todos"],
  },
  {
    id: "evadocente",
    name: "Evadocente",
    description: "Evaluación docente",
    icon: Star,
    href: "/evaluacion",
    tabs: ["todos"],
  },
  // {
  //   id: "leo",
  //   name: "LEO IA",
  //   description: "Acompañamiento",
  //   icon: Sparkles,
  //   soon: true,
  //   tabs: ["todos", "bienestar"],
  // },
  // {
  //   id: "correo",
  //   name: "Correo",
  //   description: "Cuenta institucional",
  //   icon: Mail,
  //   soon: true,
  //   tabs: ["todos"],
  // },
  {
    id: "pse",
    name: "PSE",
    description: "Pagos en línea",
    icon: CircleDollarSign,
    soon: true,
    tabs: ["todos"],
  },
];

const TABS: Array<{ id: TabId; label: string }> = [
  { id: "todos", label: "Todos" },
  { id: "bienestar", label: "Bienestar" },
];

export default function ServicesDirectory() {
  const [tab, setTab] = useState<TabId>("todos");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const toggleSearch = () => {
    setSearchOpen((open) => {
      const next = !open;
      if (next) {
        window.setTimeout(() => inputRef.current?.focus(), 40);
      } else {
        setQuery("");
      }
      return next;
    });
  };

  const visibleItems = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return ITEMS.filter((item) => {
      const inTab = item.tabs.includes(tab);
      const matches =
        !needle ||
        item.name.toLowerCase().includes(needle) ||
        item.description.toLowerCase().includes(needle);
      return inTab && matches;
    });
  }, [tab, query]);

  return (
    <div className="screen lg:pb-10">
      <div className="lg:mx-auto lg:max-w-4xl">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em] text-ink">
            Servicios
          </h1>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Todo lo de la U, en un solo lugar.
          </p>
        </div>
        <button
          type="button"
          onClick={toggleSearch}
          aria-label={searchOpen ? "Cerrar búsqueda" : "Buscar servicios"}
          aria-expanded={searchOpen}
          aria-controls="services-search"
          className="round-btn"
        >
          {searchOpen ? (
            <X size={17} aria-hidden="true" />
          ) : (
            <Search size={17} aria-hidden="true" />
          )}
        </button>
      </header>

      {searchOpen ? (
        <div id="services-search" className="relative mt-3">
          <Search
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar un servicio…"
            aria-label="Buscar un servicio"
            className="form-input pl-10"
          />
        </div>
      ) : null}

      <div
        role="tablist"
        aria-label="Filtrar servicios"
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

      {visibleItems.length > 0 ? (
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const cardClass =
              "card relative flex min-h-[112px] flex-col rounded-[18px] p-3.5";
            const content = (
              <>
                <span className="icon-tile h-9 w-9 rounded-[11px]">
                  <Icon size={17} strokeWidth={2} aria-hidden="true" />
                </span>
                <p className="mt-2.5 text-[12.5px] font-semibold leading-tight text-ink">
                  {item.name}
                </p>
                <p className="mt-1 text-[10.5px] leading-[1.4] text-muted">
                  {item.description}
                </p>
                {item.soon ? (
                  <span className="mt-2 inline-flex w-fit items-center rounded-full bg-lavender px-2 py-0.5 text-[9px] font-semibold text-brand-purple/80">
                    Próximamente
                  </span>
                ) : null}
              </>
            );

            if (item.soon || !item.href) {
              return (
                <div
                  key={item.id}
                  aria-disabled="true"
                  className={cn(cardClass, "opacity-80")}
                >
                  {content}
                </div>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn(cardClass, "transition active:scale-[0.99]")}
              >
                {content}
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="card mt-4 rounded-[18px] p-5 text-center">
          <p className="text-[13px] font-semibold text-ink">
            No encontramos ese servicio
          </p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            Prueba con otro nombre o cambia de pestaña.
          </p>
        </div>
      )}

      {tab === "bienestar" ? (
        <p className="mt-3 text-center text-[10.5px] leading-relaxed text-muted">
          Más servicios de Bienestar estarán disponibles en una próxima fase.
        </p>
      ) : null}

      <p className="mt-5 px-4 text-center text-[10.5px] leading-[1.6] text-muted">
        Los servicios se abren en sus sitios oficiales. El dominio se muestra
        antes de salir de Mi Uniautónoma.
      </p>
      </div>
    </div>
  );
}
