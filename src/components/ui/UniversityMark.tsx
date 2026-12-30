import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Logo oficial de la Uniautónoma del Cauca en blanco sobre transparente
 * (derivado de Referencias/UI/Recurso 5.png). Se usa en las mismas posiciones
 * del prototipo: Login (esquina superior derecha) y tarjeta del carnet.
 */
export default function UniversityMark({
  className,
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/images/logo-uniautonoma-white.png"
      alt="Uniautónoma del Cauca"
      width={640}
      height={626}
      priority={priority}
      sizes="140px"
      draggable={false}
      className={cn("h-auto select-none", className ?? "w-[104px]")}
    />
  );
}
