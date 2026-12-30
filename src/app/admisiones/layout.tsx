import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { LogOut } from 'lucide-react';
import { requireAdmisiones } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Panel de admisiones',
  robots: { index: false, follow: false },
};

export default async function AdmisionesLayout({ children }: { children: ReactNode }) {
  const { usuario } = await requireAdmisiones();

  return (
    <div className="min-h-dvh bg-app-bg">
      <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[1500px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/admisiones" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-[12px] bg-brand-purple text-[12px] font-bold text-white">
              Mu
            </span>
            <span className="min-w-0">
              <span className="block text-[13.5px] font-bold leading-tight text-ink">
                Panel de admisiones
              </span>
              <span className="block text-[10px] text-muted">Mi Uniautónoma</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-[11.5px] font-semibold leading-tight text-ink">
                {usuario.nombreCompleto}
              </p>
              <p className="text-[10px] text-muted">{usuario.roles.join(', ')}</p>
            </div>
            <form action="/api/auth/logout" method="post">
              <button
                type="submit"
                className="btn btn-secondary h-9 rounded-[12px] px-3 text-[11.5px]"
              >
                <LogOut size={14} aria-hidden="true" />
                Salir
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1500px] px-4 py-4 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
