/**
 * Registro central de enlaces externos de Mi Uniautónoma.
 * Cambiar una URL aquí (o en .env.local) no obliga a tocar componentes.
 */

function envUrl(value: string | undefined, fallback: string): string {
  const clean = value?.trim();
  return clean ? clean : fallback;
}

const NOVA_URL = envUrl(
  process.env.NEXT_PUBLIC_NOVA_URL,
  "https://nova.uniautonoma.edu.co/",
);
const MOODLE_URL = envUrl(
  process.env.NEXT_PUBLIC_MOODLE_URL,
  "https://moodle.uniautonoma.edu.co/login/index.php",
);

const PORTAL_URL = "https://portal.uniautonoma.edu.co/";

export const siteConfig = {
  portalUrl: PORTAL_URL,
  portalServicesUrl: "https://portal.uniautonoma.edu.co/servicios-2",
  politicaDatosUrl: envUrl(process.env.NEXT_PUBLIC_POLITICA_DATOS_URL, PORTAL_URL),
  terminosUrl: envUrl(process.env.NEXT_PUBLIC_TERMINOS_URL, PORTAL_URL),
  novaUrl: NOVA_URL,
  novaPqrsUrl: envUrl(
    process.env.NEXT_PUBLIC_NOVA_PQRS_URL,
    "https://nova.uniautonoma.edu.co/pqrs",
  ),
  novaHelpdeskUrl: envUrl(
    process.env.NEXT_PUBLIC_NOVA_HELPDESK_URL,
    "https://nova.uniautonoma.edu.co/dashboard",
  ),
  moodleUrl: MOODLE_URL,
  evadocenteUrl: envUrl(
    process.env.NEXT_PUBLIC_EVADOCENTE_URL,
    "https://nova.uniautonoma.edu.co/Evadocente-app/login",
  ),
  bibliotecaUrl: "https://biblioteca.uniautonoma.edu.co/",
} as const;

export const SERVICE_SLUGS = ["moodle", "nova", "biblioteca"] as const;
export type ServiceSlug = (typeof SERVICE_SLUGS)[number];

export interface ExternalService {
  slug: ServiceSlug;
  name: string;
  domain: string;
  url: string;
  eyebrow: string;
  heading: string;
  summary: string;
  bullets: string[];
  ctaLabel: string;
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

/**
 * Servicios externos que se abren desde la PWA. No hay WebView:
 * la PWA muestra una pantalla de salida y el sistema oficial se abre en una
 * pestaña nueva del navegador.
 */
export const SERVICES: Record<ServiceSlug, ExternalService> = {
  moodle: {
    slug: "moodle",
    name: "Moodle",
    domain: hostOf(MOODLE_URL),
    url: MOODLE_URL,
    eyebrow: "Aulas virtuales",
    heading: "Cursos y tareas",
    summary:
      "Entra a tus cursos, materiales, tareas y evaluaciones en el aula virtual oficial de la Universidad.",
    bullets: [
      "Cursos y materiales de clase",
      "Tareas, foros y evaluaciones",
      "Entrega de trabajos",
    ],
    ctaLabel: "Abrir Moodle",
  },
  nova: {
    slug: "nova",
    name: "NOVA",
    domain: hostOf(NOVA_URL),
    url: NOVA_URL,
    eyebrow: "Trámites y soporte",
    heading: "PQRS, Mesa de ayuda y trámites",
    summary:
      "Radica y consulta PQRS, solicita apoyo a la Mesa de ayuda y accede a los trámites institucionales en NOVA.",
    bullets: [
      "PQRS y peticiones",
      "Mesa de ayuda",
      "Trámites institucionales",
    ],
    ctaLabel: "Abrir NOVA",
  },

  biblioteca: {
    slug: "biblioteca",
    name: "Biblioteca",
    domain: hostOf(siteConfig.bibliotecaUrl),
    url: siteConfig.bibliotecaUrl,
    eyebrow: "Catálogo y préstamos",
    heading: "Catálogo y préstamos",
    summary:
      "Consulta el catálogo de libros, revistas y recursos digitales, y gestiona tus préstamos en la biblioteca oficial.",
    bullets: [
      "Catálogo de libros y revistas",
      "Recursos digitales y bases de datos",
      "Gestión de préstamos y reservas",
    ],
    ctaLabel: "Abrir Biblioteca",
  },
};

export function getService(slug: string): ExternalService | undefined {
  return (SERVICE_SLUGS as readonly string[]).includes(slug)
    ? SERVICES[slug as ServiceSlug]
    : undefined;
}

export function getServiceDomain(url: string): string {
  return hostOf(url);
}
