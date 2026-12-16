"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import NewsCard from "./NewsCard";
import type { NewsItem } from "@/lib/news";
import { cn } from "@/lib/utils";

/**
 * Carrusel de noticias: muestra una sola tarjeta a la vez y permite avanzar
 * con swipe, flechas o indicadores. Se pausa al interactuar y respeta
 * prefers-reduced-motion.
 */
export default function NewsCarousel({ items }: { items: NewsItem[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef(0);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = items.length;

  const goTo = useCallback(
    (target: number) => {
      if (count === 0) return;
      const next = ((target % count) + count) % count;
      indexRef.current = next;
      setIndex(next);
      const track = trackRef.current;
      if (track) {
        track.scrollTo({
          left: next * track.clientWidth,
          behavior: "smooth",
        });
      }
    },
    [count],
  );

  const handleScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const next = Math.max(
      0,
      Math.min(
        count - 1,
        Math.round(track.scrollLeft / Math.max(1, track.clientWidth)),
      ),
    );
    if (next !== indexRef.current) {
      indexRef.current = next;
      setIndex(next);
    }
  }, [count]);

  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      goTo(indexRef.current + 1);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [paused, count, goTo]);

  if (count === 0) return null;

  return (
    <div
      className="mt-3"
      role="region"
      aria-roledescription="carrusel"
      aria-label="Noticias de la Universidad"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="no-scrollbar -mx-5 flex snap-x snap-mandatory overflow-x-auto scroll-smooth lg:mx-0"
      >
        {items.map((item, position) => (
          <div
            key={item.id}
            role="group"
            aria-roledescription="diapositiva"
            aria-label={`Noticia ${position + 1} de ${count}`}
            className="w-full shrink-0 snap-center px-5 lg:px-0"
          >
            <NewsCard item={item} />
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5" aria-label="Seleccionar noticia">
          {items.map((item, position) => (
            <button
              key={item.id}
              type="button"
              onClick={() => goTo(position)}
              aria-label={`Ir a la noticia ${position + 1}`}
              aria-current={position === index ? "true" : undefined}
              className={cn(
                "h-1.5 rounded-full transition-all duration-300",
                position === index
                  ? "w-5 bg-brand-purple"
                  : "w-1.5 bg-brand-purple/25 hover:bg-brand-purple/45",
              )}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10.5px] font-medium tabular-nums text-muted">
            {index + 1} / {count}
          </span>
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label="Noticia anterior"
            className="grid h-8 w-8 place-items-center rounded-full border border-line bg-white text-brand-purple shadow-[0_4px_10px_rgba(59,30,138,0.05)] transition hover:bg-lavender"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label="Siguiente noticia"
            className="grid h-8 w-8 place-items-center rounded-full border border-line bg-white text-brand-purple shadow-[0_4px_10px_rgba(59,30,138,0.05)] transition hover:bg-lavender"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
