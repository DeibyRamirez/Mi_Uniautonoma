"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, Search, X, type LucideIcon } from "lucide-react";
import {
  BookOpen,
  CircleDollarSign,
  GraduationCap,
  Library,
  MessagesSquare,
  Star,
  CircleCheckBig,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getEnabledSystems, buildLaunchUrl, getAccessLabel } from "@/lib/third-party-registry";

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
  {
    id: "pse",
    name: "PSE",
    description: "Pagos en línea",
    icon: CircleDollarSign,
    soon: true,
    tabs: ["todos"],
  },
  {
    id: "test-sso-generico",
    name: "Test SSO Genérico (Validación)",
    description: "Valida que login_hint + hd funcionan en Google",
    icon: CircleCheckBig,
    tabs: ["todos"],
  },
];

const TABS: Array<{ id: TabId; label: string }> = [
  { id: "todos", label: "Todos" },
  { id: "bienestar", label: "Bienestar" },
];

interface ServicesDirectoryProps {
  userEmail: string;
}

export default function ServicesDirectory({ userEmail }: ServicesDirectoryProps) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("todos");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);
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

  // Handler para lanzar un sistema externo.
  // - google-session (NOVA): abre con login_hint y reutiliza la sesión de Google.
  // - manual (Moodle, DataSAE, Biblioteca…): abre su URL sin pasarle datos.
  const handleLaunch = async (item: DirectoryItem) => {
    const system = getEnabledSystems().find((s) => s.id === item.id);

    // Sin sistema registrado, navegación interna.
    if (!system) {
      if (item.href) {
        router.push(item.href);
      }
      return;
    }

    setLoadingId(item.id);

    try {
      // Auditoría antes de lanzar
      await fetch("/api/audit/third-party-launch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thirdPartyId: item.id }),
        credentials: "same-origin",
        keepalive: true,
      });
    } catch {
      // No bloquear lanzamiento si falla auditoría
      console.warn("[ServicesDirectory] Audit log failed");
    }

    const launchUrl = buildLaunchUrl(system, userEmail);
    window.open(launchUrl, "_blank", "noopener,noreferrer");

    setLoadingId(null);
  };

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
            const system = getEnabledSystems().find((s) => s.id === item.id);
            const accessLabel = system ? getAccessLabel(system) : null;
            const isDisabled = item.soon || (!system && !item.href);
            const isLoading = loadingId === item.id;

            // Las tarjetas deshabilitadas no deben insinuar que se pueden abrir.
            const cardClass = cn(
              "card relative flex min-h-[112px] flex-col items-start text-left rounded-[18px] p-3.5",
              !isDisabled && "card-interactive card-interactive--hint",
            );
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
                ) : accessLabel ? (
                  // Sistemas que no vuelven a pedir credenciales.
                  <div className="mt-2 flex items-center justify-start gap-1.5 text-[10px] font-medium text-muted/70">
                    <svg
                      className="w-3.5 h-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <span>{accessLabel}</span>
                  </div>
                ) : (
                  // Los demás tienen login propio en su sitio.
                  <div className="mt-2 flex items-center justify-start gap-1.5 text-[10px] font-medium text-muted/70">
                    <ExternalLink size={13} aria-hidden="true" />
                    <span>Login propio</span>
                  </div>
                )}
              </>
            );

            if (isDisabled) {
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

            // Cualquier sistema registrado abre su sitio oficial; la diferencia
            // de autenticación la resuelve buildLaunchUrl según `auth`.
            if (system) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLaunch(item)}
                  disabled={isLoading}
                  className={cn(
                    cardClass,
                    "focus-visible:outline-offset-2 focus-visible:outline-brand-purple"
                  )}
                  aria-label={`Abrir ${item.name}`}
                >
                  {content}
                  {isLoading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-[18px]">
                      <Loader2 className="w-5 h-5 animate-spin text-brand-purple" aria-hidden="true" />
                    </div>
                  )}
                </button>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href ?? `#`}
                className={cardClass}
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
        Los servicios se abren en sus sitios oficiales. NOVA, Evadocente y
        Autoservicio reutilizan tu cuenta de Google; Moodle y Biblioteca piden su
        propio inicio de sesión.
      </p>
      </div>
    </div>
  );
}