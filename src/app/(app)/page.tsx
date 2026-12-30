import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ClipboardList,
  IdCard,
  LayoutGrid,
  Library,
  MessagesSquare,
  Newspaper,
  Star,
  type LucideIcon,
} from "lucide-react";
import NewsCarousel from "@/components/news/NewsCarousel";
import AspiranteOnboarding from "@/components/onboarding/AspiranteOnboarding";
import Quimerito from "@/components/ui/Quimerito";
import { esAspirante, requireUser, tieneRolAdmision } from "@/lib/auth";
import { obtenerUsuarioPorId } from "@/lib/auth/users";
import { siteConfig } from "@/lib/links";
import { getLatestNews } from "@/lib/news";
import { cn, getAvatarLetter } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Hoy",
};

interface QuickAccess {
  title: string;
  subtitle: string;
  href: string | null;
  icon: LucideIcon;
}

const QUICK_ACCESS: QuickAccess[] = [
  {
    title: "Moodle",
    subtitle: "Cursos y tareas",
    href: "/servicio/moodle",
    icon: BookOpen,
  },
  {
    title: "NOVA",
    subtitle: "PQRS y mesa de ayuda",
    href: "/servicio/nova",
    icon: MessagesSquare,
  },
  {
    title: "Biblioteca",
    subtitle: "Catálogo y recursos",
    href: "/servicio/biblioteca",
    icon: Library,
  },
  {
    title: "Trámites",
    subtitle: "Solicitudes y PQRS",
    href: "/tramites",
    icon: ClipboardList,
  },
];

function QuickActionCard({
  icon: Icon,
  title,
  subtitle,
  href,
  cta,
  variant,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  href: string;
  cta: string;
  variant: "orange" | "purple";
}) {
  return (
    <Link
      href={href}
      className="card card-interactive card-interactive--hint flex flex-col rounded-[20px] p-3.5"
    >
      <span className="icon-tile h-9 w-9 rounded-[11px]">
        <Icon size={17} strokeWidth={2} aria-hidden="true" />
      </span>
      <p className="mt-2.5 text-[13px] font-semibold leading-tight text-ink">
        {title}
      </p>
      <p className="mt-0.5 text-[10.5px] leading-snug text-muted">
        {subtitle}
      </p>
      <span
        className={cn(
          "btn mt-3 h-9 rounded-[12px] px-2 text-[12.5px]",
          variant === "orange" ? "btn-primary" : "btn-purple",
        )}
      >
        {cta}
      </span>
    </Link>
  );
}

export default async function HomePage() {
  const user = await requireUser();
  if (tieneRolAdmision(user.roles)) redirect('/admisiones');
  const news = await getLatestNews(6);
  const mostrarOnboarding = esAspirante(user);
  let onboardingVisto = true;
  if (mostrarOnboarding) {
    const usuario = await obtenerUsuarioPorId(user.id);
    onboardingVisto = Boolean(usuario?.onboardingAspiranteVistoEn);
  }

  return (
    <div className="screen lg:pb-10">
      <header className="flex items-center justify-between">
        <h1 className="text-[26px] font-bold leading-none tracking-[-0.02em] text-ink">
          Hoy
        </h1>
        <Link
          href="/perfil"
          aria-label="Ir a mi perfil"
          className="flex items-center gap-1.5 rounded-full"
        >
          <span className="grid h-[38px] w-[38px] place-items-center rounded-full bg-brand-orange text-[14px] font-semibold leading-none text-white shadow-[0_6px_14px_rgba(242,84,45,0.28)]">
            {getAvatarLetter(user.name)}
          </span>
          <ChevronDown size={14} className="text-muted" aria-hidden="true" />
        </Link>
      </header>

      {mostrarOnboarding && <AspiranteOnboarding autoOpen={!onboardingVisto} />}

      <div className="mt-4 grid gap-0 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start lg:gap-6">
        <div className="min-w-0">
          {/* Tarjeta principal: registro de aspirantes */}
          <section className="hero-gradient relative overflow-hidden rounded-[22px] p-5 text-white shadow-[0_14px_30px_rgba(59,30,138,0.22)] lg:p-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-white/[0.07]"
            />
            <span className="pill bg-peach-strong text-brand-orange-dark">
              Admisiones
            </span>
            <h2 className="relative mt-3 max-w-[210px] text-[21px] font-bold leading-[1.18] tracking-[-0.015em] sm:max-w-[260px] lg:max-w-[368px] lg:text-[26px]">
              ¿Quieres ser parte de la familia Uniautónoma?
            </h2>
            <p className="relative mt-1.5 max-w-[205px] text-[12px] leading-[1.5] text-white/80 sm:max-w-[250px] lg:max-w-[350px] lg:text-[13px]">
              Inicia tu inscripción como aspirante y conoce el paso a paso de tu
              proceso.
            </p>
            <Link
              href="/admision"
              className="btn btn-white relative mt-4 h-[42px] rounded-[14px] text-[13px] lg:mt-5 lg:w-auto lg:px-6"
            >
              Inscribirme
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <Quimerito
              variant="descanso"
              className="absolute -bottom-2 right-1 z-0 w-[96px] drop-shadow-[0_10px_20px_rgba(20,8,60,0.35)] sm:w-[132px] lg:w-[120px]"
              sizes="(max-width: 640px) 96px, 132px"
            />
          </section>

          {/* Evaluación Docente */}
      <Link
        href="/evaluacion"
        className="mt-3 flex items-center gap-3 rounded-[20px] bg-peach p-3.5 transition active:scale-[0.995]"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-brand-orange">
          <Star size={15} fill="currentColor" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold leading-tight text-ink">
            Evaluación Docente
          </span>
          <span className="mt-0.5 block text-[10.5px] leading-snug text-muted">
            Consulta la ventana oficial en Evadocente
          </span>
        </span>
        <span className="btn btn-primary h-9 w-[84px] shrink-0 rounded-[12px] px-0 text-[12.5px]">
          Evaluar
        </span>
      </Link>

          {/* Carnet y Servicios */}
          <div className="mt-3 grid grid-cols-2 gap-3">
            <QuickActionCard
              icon={IdCard}
              title="Carnet digital"
              subtitle="Próximamente"
              href="/carnet"
              cta="Abrir"
              variant="orange"
            />
            <QuickActionCard
              icon={LayoutGrid}
              title="Servicios"
              subtitle="Todo en un lugar"
              href="/servicios"
              cta="Abrir"
              variant="purple"
            />
          </div>
        </div>

        <div className="min-w-0">
          {/* Accesos rápidos */}
          <section
            aria-labelledby="quick-access-title"
            className="mt-5 lg:mt-0"
          >
        <h2
          id="quick-access-title"
          className="text-[16px] font-bold tracking-[-0.01em] text-ink"
        >
          Accesos rápidos
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {QUICK_ACCESS.map((item) => {
            const Icon = item.icon;
            if (!item.href) {
              return (
                <div
                  key={item.title}
                  aria-disabled="true"
                  className="card relative isolate flex min-h-[102px] flex-col overflow-hidden rounded-[20px] p-3.5 opacity-80"
                >
                  {/* <DecorativeSquares variant="lavender" /> */}
                  <div className="relative z-10 flex items-center gap-2.5">
                    <span className="icon-tile h-9 w-9 rounded-[11px]">
                      <Icon size={17} strokeWidth={2} aria-hidden="true" />
                    </span>
                    <span className="text-[12.5px] font-semibold leading-tight text-ink">
                      {item.title}
                    </span>
                  </div>
                  <span className="relative z-10 mt-2 inline-flex w-fit items-center rounded-full bg-lavender px-2 py-0.5 text-[9.5px] font-semibold text-brand-purple">
                    {item.subtitle}
                  </span>
                </div>
              );
            }

            return (
              <Link
                key={item.title}
                href={item.href}
                className="card card-interactive card-interactive--hint relative isolate flex min-h-[102px] flex-col overflow-hidden rounded-[20px] p-3.5"
              >
                {/* <DecorativeSquares variant="blue" /> */}
                <div className="relative z-10 flex items-center gap-2.5">
                  <span className="icon-tile h-9 w-9 rounded-[11px]">
                    <Icon size={17} strokeWidth={2} aria-hidden="true" />
                  </span>
                  <span className="text-[12.5px] font-semibold leading-tight text-ink">
                    {item.title}
                  </span>
                </div>
                <span className="relative z-10 mt-2 block text-[10.5px] leading-snug text-muted">
                  {item.subtitle}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Noticias WordPress */}
      <section aria-labelledby="news-title" className="mt-6">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="news-title"
            className="text-[17px] font-bold tracking-[-0.01em] text-ink"
          >
            Noticias
          </h2>
          <a
            href={siteConfig.portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-purple"
          >
            Ver todas
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </div>

        {news.ok && news.items.length > 0 ? (
          <NewsCarousel items={news.items} />
        ) : (
          <div className="card mt-3 flex items-center gap-3 rounded-[20px] p-4">
            <span className="icon-tile">
              <Newspaper size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold text-ink">
                No pudimos cargar las noticias
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted">
                Revisa tu conexión o consulta las novedades directamente en el
                portal.
              </p>
            </div>
            <a
              href={siteConfig.portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Abrir el portal de noticias"
              className="round-btn"
            >
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        )}
          </section>
        </div>
      </div>
    </div>
  );
}
