/**
 * Registro central de enlaces externos de Mi Uniautónoma.
 * Cambiar una URL aquí (o en .env.local) no obliga a tocar componentes.
 */

function envUrl(value: string | undefined, fallback: string): string {
  const clean = value?.trim();
  return clean ? clean : fallback;
}

const DATASAE_URL = envUrl(
  process.env.NEXT_PUBLIC_DATASAE_URL,
  "https://uniautonomacauca.datasae.co/",
);
const NOVA_URL = envUrl(
  process.env.NEXT_PUBLIC_NOVA_URL,
  "https://nova.uniautonoma.edu.co/",
);
const MOODLE_URL = envUrl(
  process.env.NEXT_PUBLIC_MOODLE_URL,
  "https://moodle.uniautonoma.edu.co/login/index.php",
);

export const siteConfig = {
  portalUrl: "https://portal.uniautonoma.edu.co/",
  portalServicesUrl: "https://portal.uniautonoma.edu.co/servicios-2",
  datasaeUrl: DATASAE_URL,
  /** Deep link al carnet dentro de DataSAE. Cae a la raíz mientras TI lo confirme. */
  datasaeCarnetUrl: envUrl(process.env.NEXT_PUBLIC_DATASAE_CARNET_URL, DATASAE_URL),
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

export const SERVICE_SLUGS = ["moodle", "datasae", "nova", "biblioteca"] as const;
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
  datasae: {
    slug: "datasae",
    name: "DataSAE",
    domain: hostOf(DATASAE_URL),
    url: DATASAE_URL,
    eyebrow: "Sistema académico",
    heading: "Autoservicio, horario y notas",
    summary:
      "Consulta tu horario, tus notas, tu carnet y los servicios académicos en el sistema oficial DataSAE.",
    bullets: [
      "Horario, salón y sede",
      "Notas y estado académico",
      "Carnet digital oficial",
    ],
    ctaLabel: "Abrir DataSAE",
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
