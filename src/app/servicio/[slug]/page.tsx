import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BookOpen,
  Check,
  ExternalLink,
  GlobeLock,
  GraduationCap,
  MessagesSquare,
  X,
  type LucideIcon,
} from "lucide-react";
import DecorativeSquares from "@/components/ui/DecorativeSquares";
import {
  SERVICE_SLUGS,
  getService,
  type ServiceSlug,
} from "@/lib/links";

const SERVICE_ICONS: Record<ServiceSlug, LucideIcon> = {
  moodle: BookOpen,
  datasae: GraduationCap,
  nova: MessagesSquare,
  biblioteca: BookOpen,
};

interface ServicePageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return SERVICE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: ServicePageProps): Promise<Metadata> {
  const { slug } = await params;
  const service = getService(slug);
  return { title: service ? service.name : "Servicio" };
}

/**
 * Reemplazo de la pantalla 08 (WebView) del prototipo: una pantalla de salida
 * transparente que muestra el dominio oficial y abre el sistema en una pestaña
 * nueva. No se incrusta contenido de terceros.
 */
export default async function ServicePage({ params }: ServicePageProps) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) notFound();

  const Icon = SERVICE_ICONS[service.slug];

  return (
    <div className="min-h-dvh bg-app-bg pb-8">
      <div className="mx-auto w-full max-w-2xl">
      <header className="flex items-center gap-3 border-b border-line bg-white px-5 pb-4 pt-5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lavender-strong text-brand-purple">
          <Icon size={19} strokeWidth={2} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold leading-tight text-ink">
            {service.name}
          </p>
          <p className="mt-0.5 truncate text-[10.5px] text-muted">
            {service.domain}
          </p>
        </div>
        <Link
          href="/"
          aria-label="Cerrar y volver a Hoy"
          className="grid h-9 w-9 place-items-center rounded-full text-muted transition hover:bg-lavender hover:text-ink"
        >
          <X size={19} aria-hidden="true" />
        </Link>
      </header>

      <div className="px-5 pt-5">
        <section className="card relative isolate overflow-hidden rounded-[22px] p-5">
          {/* <DecorativeSquares variant="orange" /> */}
          <span className="pill pill-peach relative z-10">
            {service.eyebrow}
          </span>
          <h1 className="relative z-10 mt-3 max-w-[62%] text-[21px] font-bold leading-[1.2] tracking-[-0.015em] text-ink">
            {service.heading}
          </h1>
          <p className="relative z-10 mt-1.5 max-w-[62%] text-[12px] leading-[1.55] text-muted">
            {service.summary}
          </p>
        </section>

        <section className="card mt-3 rounded-[22px] p-4">
          <div className="flex items-center gap-3">
            <span className="icon-tile">
              <GlobeLock size={17} strokeWidth={2} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold leading-tight text-ink">
                Acceso oficial
              </p>
              <p className="mt-0.5 text-[10.5px] leading-snug text-muted">
                Se abre en una pestaña nueva, fuera de Mi Uniautónoma.
              </p>
            </div>
          </div>

          <ul className="mt-4 space-y-2.5">
            {service.bullets.map((bullet) => (
              <li
                key={bullet}
                className="flex items-start gap-2.5 text-[12px] leading-snug text-muted"
              >
                <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-lavender-strong text-brand-purple">
                  <Check size={10} strokeWidth={3} aria-hidden="true" />
                </span>
                {bullet}
              </li>
            ))}
          </ul>

          <a
            href={service.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary mt-4"
          >
            {service.ctaLabel}
            <ExternalLink size={15} aria-hidden="true" />
          </a>
        </section>

        <p className="mt-5 px-3 text-center text-[11px] leading-[1.65] text-muted">
          Vas a salir de Mi Uniautónoma hacia{" "}
          <strong className="font-semibold text-ink">{service.name}</strong>. El
          dominio oficial{" "}
          <strong className="font-semibold text-ink">{service.domain}</strong>{" "}
          se muestra en el navegador; el contenido y las credenciales los
          gestiona la Universidad.
        </p>

        <Link href="/" className="btn btn-secondary mt-8">
          Cerrar y volver
        </Link>
      </div>
      </div>
    </div>
  );
}
