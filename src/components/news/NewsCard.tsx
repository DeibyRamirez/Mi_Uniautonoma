import { ArrowUpRight, Newspaper } from "lucide-react";
import { formatNewsDate, type NewsItem } from "@/lib/news";

/** Tarjeta de noticia del portal institucional (enlace externo, sin WebView). */
export default function NewsCard({ item }: { item: NewsItem }) {
  return (
    <article className="card card-interactive card-interactive--hint h-full w-full overflow-hidden rounded-[20px]">
      <a
        href={item.link}
        target="_blank"
        rel="noopener noreferrer"
        className="block h-full focus-visible:outline-offset-4"
      >
        <div className="relative h-[150px] w-full overflow-hidden bg-lavender-strong">
          {item.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.imageUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-brand-purple/55">
              <Newspaper size={34} strokeWidth={1.6} aria-hidden="true" />
            </div>
          )}
        </div>
        <div className="p-4">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-brand-orange">
            {formatNewsDate(item.date) || "Actualidad"}
          </p>
          <h3 className="mt-1.5 line-clamp-2 text-[15px] font-semibold leading-[1.32] text-ink">
            {item.title}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-[12px] leading-[1.55] text-muted">
            {item.excerpt}
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-brand-purple">
            Leer más
            <ArrowUpRight size={13} aria-hidden="true" />
          </span>
        </div>
      </a>
    </article>
  );
}
