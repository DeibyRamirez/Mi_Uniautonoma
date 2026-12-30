import type { Metadata } from 'next';
import Link from 'next/link';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ArrowLeft } from 'lucide-react';
import { CONFIG_INSCRIPCION } from '@/lib/admision/config';
import {
  obtenerDepartamentosConMunicipios,
  obtenerProgramasPublicados,
} from '@/lib/oferta/queries';
import InscripcionForm from './InscripcionForm';

export const metadata: Metadata = {
  title: 'Inscripción de aspirantes',
  description:
    'Formulario de inscripción para aspirantes a la Universidad Autónoma del Cauca.',
};

// La oferta académica y los municipios se consultan en cada petición (BD).
export const dynamic = 'force-dynamic';

/** Usa las imágenes locales en public/Carreras/<imagenR> si existen. */
function imagenLocalSegura(imagenR: string | null): string | null {
  if (!imagenR || !/^[A-Za-z0-9._-]+$/.test(imagenR)) return null;
  const ruta = join(process.cwd(), 'public', 'Carreras', imagenR);
  return existsSync(ruta) ? `/Carreras/${imagenR}` : null;
}

export default async function AdmisionPage() {
  const [programas, departamentos] = await Promise.all([
    obtenerProgramasPublicados(),
    obtenerDepartamentosConMunicipios(),
  ]);

  const programasFormulario = programas.map((programa) => ({
    ...programa,
    imagenLocal: imagenLocalSegura(programa.imagenR),
  }));

  return (
    <main className="min-h-dvh bg-app-bg lg:flex lg:h-dvh lg:flex-col lg:overflow-hidden">
      <div className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col gap-3 px-3 py-3 sm:px-6 sm:py-4 lg:min-h-0 lg:px-8">
        <header className="flex shrink-0 items-center justify-between gap-3">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[11.5px] font-semibold text-brand-purple shadow-sm transition hover:border-brand-orange/40 hover:text-brand-orange-dark"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Volver a iniciar sesión
          </Link>
          <p className="hidden text-[10px] font-semibold uppercase tracking-[0.14em] text-muted sm:block">
            Universidad Autónoma del Cauca · Admisiones
          </p>
        </header>

        <InscripcionForm
          programas={programasFormulario}
          departamentos={departamentos}
          pago={CONFIG_INSCRIPCION}
        />
      </div>
    </main>
  );
}
