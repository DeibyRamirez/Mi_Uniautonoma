"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  Heart,
  Home,
  LayoutGrid,
  Map,
  UserRound,
  type LucideIcon,
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const ITEMS: NavItem[] = [
  { href: "/", label: "Hoy", icon: Home },
  { href: "/mapa", label: "Mapa", icon: Map },
  { href: "/servicios", label: "Servicios", icon: LayoutGrid },
  { href: "/tramites", label: "Trámites", icon: ClipboardList },
  { href: "/bienestar", label: "Bienestar", icon: Heart },
  { href: "/perfil", label: "Perfil", icon: UserRound },
];

function activeHref(pathname: string): string | null {
  if (pathname === "/") return "/";
  if (pathname.startsWith("/mapa")) return "/mapa";
  if (pathname.startsWith("/servicios")) return "/servicios";
  if (pathname.startsWith("/tramites")) return "/tramites";
  if (pathname.startsWith("/bienestar")) return "/bienestar";
  if (pathname.startsWith("/perfil")) return "/perfil";
  // Evaluación Docente es una subpantalla de Hoy en el prototipo.
  if (pathname.startsWith("/evaluacion")) return "/";
  return null;
}

export default function BottomNav() {
  const pathname = usePathname();
  const current = activeHref(pathname);

  return (
    <nav className="bottom-nav" aria-label="Navegación principal">
      <div className="mb-7 hidden items-center gap-3 px-2 lg:flex">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-brand-orange text-[18px] font-bold leading-none text-white shadow-[0_8px_18px_rgba(242,84,45,0.28)]">
          Mu
        </span>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold leading-tight tracking-[-0.01em] text-ink">
            Mi Uniautónoma
          </p>
          <p className="mt-0.5 truncate text-[10.5px] text-muted">
            La U, en tu bolsillo
          </p>
        </div>
      </div>

      <div className="contents lg:flex lg:flex-col lg:gap-1">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = current === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="bottom-nav__item"
              data-active={isActive ? "true" : "false"}
              aria-current={isActive ? "page" : undefined}
            >
              <span className="bottom-nav__icon">
                <Icon
                  size={19}
                  strokeWidth={isActive ? 2.3 : 1.9}
                  aria-hidden="true"
                />
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      <div className="mt-auto hidden rounded-[16px] bg-lavender px-3.5 py-3 text-[10.5px] leading-[1.55] text-muted lg:block">
        <p className="font-semibold text-ink">Mi Uniautónoma</p>
        <p className="mt-0.5">Registro de aspirantes y servicios institucionales.</p>
      </div>
    </nav>
  );
}
