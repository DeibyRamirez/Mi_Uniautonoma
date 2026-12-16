import { decode } from "he";

export interface NewsItem {
  id: number;
  title: string;
  excerpt: string;
  date: string;
  link: string;
  imageUrl: string | null;
}

export interface NewsResult {
  items: NewsItem[];
  ok: boolean;
}

const WORDPRESS_API_URL =
  process.env.WORDPRESS_API_URL ??
  "https://portal.uniautonoma.edu.co/wp-json/wp/v2/posts";

export function stripHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function decodeText(value: unknown): string {
  if (typeof value !== "string") return "";
  return decode(stripHtml(value))
    .replace(/\s+/g, " ")
    .trim();
}

function renderedField(value: unknown): string {
  if (value && typeof value === "object" && "rendered" in value) {
    const rendered = (value as { rendered?: unknown }).rendered;
    return typeof rendered === "string" ? rendered : "";
  }
  return "";
}

function featuredImage(post: Record<string, unknown>): string | null {
  const embedded = post._embedded;
  if (!embedded || typeof embedded !== "object") return null;
  const media = (embedded as Record<string, unknown>)["wp:featuredmedia"];
  if (!Array.isArray(media) || media.length === 0) return null;
  const first = media[0];
  if (!first || typeof first !== "object") return null;
  const source = (first as Record<string, unknown>).source_url;
  return typeof source === "string" && /^https:\/\//i.test(source)
    ? source
    : null;
}

export function excerptFromText(text: string, maxLength = 165): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trimEnd()}…`;
}

/** Convierte un post crudo de WordPress en el modelo que usa la PWA. */
export function mapWordPressPost(raw: unknown): NewsItem | null {
  if (!raw || typeof raw !== "object") return null;
  const post = raw as Record<string, unknown>;
  const title = decodeText(renderedField(post.title));
  const link = typeof post.link === "string" ? post.link : "";
  const id = typeof post.id === "number" ? post.id : Number(post.id);
  if (!title || !link || !Number.isFinite(id)) return null;

  return {
    id,
    title,
    excerpt: excerptFromText(decodeText(renderedField(post.excerpt))),
    date: typeof post.date === "string" ? post.date : "",
    link,
    imageUrl: featuredImage(post),
  };
}

/** Fecha en formato corto colombiano, p. ej. “14 dic 2026”. */
export function formatNewsDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Bogota",
  })
    .format(date)
    .replace(/\./g, "");
}

export async function getLatestNews(limit = 6): Promise<NewsResult> {
  try {
    const url = new URL(WORDPRESS_API_URL);
    url.searchParams.set("_embed", "1");
    url.searchParams.set("per_page", String(limit));
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
    });
    if (!response.ok) return { items: [], ok: false };
    const data: unknown = await response.json();
    if (!Array.isArray(data)) return { items: [], ok: false };
    const items = data
      .map(mapWordPressPost)
      .filter((item): item is NewsItem => item !== null)
      .slice(0, limit);
    return { items, ok: true };
  } catch {
    return { items: [], ok: false };
  }
}
