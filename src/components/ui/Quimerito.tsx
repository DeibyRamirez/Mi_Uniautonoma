import Image from 'next/image';
import { cn } from '@/lib/utils';

export type QuimeritoVariant = 'estudio' | 'carnet' | 'inscripcion' | 'descanso';

const IMAGENES: Record<
  QuimeritoVariant,
  { src: string; width: number; height: number }
> = {
  estudio: { src: '/images/quimerito/estudio.png', width: 487, height: 480 },
  carnet: { src: '/images/quimerito/carnet.png', width: 478, height: 477 },
  inscripcion: { src: '/images/quimerito/inscripcion.png', width: 482, height: 477 },
  descanso: { src: '/images/quimerito/descanso.png', width: 482, height: 485 },
};

interface QuimeritoProps {
  variant: QuimeritoVariant;
  className?: string;
  sizes?: string;
  priority?: boolean;
  /** Por defecto es decorativo (alt vacío). Usa false si aporta información. */
  decorative?: boolean;
  alt?: string;
  float?: boolean;
}

/**
 * Quimerito, la mascota guía de la Uniautónoma.
 * Los PNG ya tienen fondo transparente; el tamaño se controla con className.
 */
export default function Quimerito({
  variant,
  className,
  sizes = '(max-width: 640px) 110px, 180px',
  priority = false,
  decorative = true,
  alt,
  float = false,
}: QuimeritoProps) {
  const imagen = IMAGENES[variant];
  return (
    <Image
      src={imagen.src}
      alt={decorative ? '' : (alt ?? 'Quimerito, mascota de la Uniautónoma')}
      aria-hidden={decorative ? true : undefined}
      width={imagen.width}
      height={imagen.height}
      sizes={sizes}
      priority={priority}
      draggable={false}
      className={cn(
        'pointer-events-none h-auto select-none object-contain',
        float && 'miu-mascot-float',
        className,
      )}
    />
  );
}
