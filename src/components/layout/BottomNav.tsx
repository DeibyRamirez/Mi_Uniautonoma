"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  Heart,
  Home,
  LayoutGrid,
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
  { href: "/servicios", label: "Servicios", icon: LayoutGrid },
  { href: "/tramites", label: "Trámites", icon: ClipboardList },
  { href: "/bienestar", label: "Bienestar", icon: Heart },
  { href: "/perfil", label: "Perfil", icon: UserRound },
];

function activeHref(pathname: string): string | null {
  if (pathname === "/") return "/";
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
    </nav>
  );
}
