import type { Metadata } from "next";
import Link from "next/link";
import Quimerito from "@/components/ui/Quimerito";

export const metadata: Metadata = {
  title: "Sin conexión",
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-app-bg px-8 text-center">
      <Quimerito
        variant="descanso"
        priority
        className="w-[164px] drop-shadow-[0_12px_22px_rgba(59,30,138,0.16)]"
        sizes="164px"
      />
      <h1 className="mt-5 text-[24px] font-bold tracking-[-0.02em] text-ink">
        Estás sin conexión
      </h1>
      <p className="mt-2 max-w-[280px] text-[13px] leading-relaxed text-muted">
        No pudimos conectarnos con Mi Uniautónoma. Revisa tu conexión a internet
        e inténtalo de nuevo.
      </p>
      <Link href="/" prefetch={false} className="btn btn-primary mt-7 w-[200px]">
        Reintentar
      </Link>
      <p className="mt-6 text-[11px] text-muted">
        Las noticias y los servicios externos necesitan conexión.
      </p>
    </main>
  );
}
