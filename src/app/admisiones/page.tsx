import Link from 'next/link';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Search,
} from 'lucide-react';
import { requireAdmisiones } from '@/lib/auth';
import { listarInscripciones, parsearFiltros } from '@/lib/admision/admin';
import {
  ESTADO_LABEL,
  ESTADO_PILL,
  ESTADOS_INSCRIPCION,
  type EstadoInscripcion,
} from '@/lib/admision/estados';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const FECHA = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Bogota',
});

const NIVEL_LABEL: Record<string, string> = {
  pregrado: 'Pregrado',
  posgrado: 'Posgrado',
  educacion_continua: 'Educación continua',
};

function nombreCompleto(item: {
  primerNombre: string;
  segundoNombre: string | null;
  primerApellido: string;
  segundoApellido: string | null;
}): string {
  return [
    item.primerNombre,
    item.segundoNombre,
    item.primerApellido,
    item.segundoApellido,
  ]
    .filter(Boolean)
    .join(' ');
}

function fecha(valor: Date | string | null): string {
  if (!valor) return '—';
  const fechaValor = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(fechaValor.getTime()) ? '—' : FECHA.format(fechaValor);
}

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdmisionesPage({ searchParams }: PageProps) {
  await requireAdmisiones();
  const params = await searchParams;
  const filtros = parsearFiltros(params);
  const data = await listarInscripciones(filtros, { perPage: 15 });

  const urlPagina = (page: number) => {
    const sp = new URLSearchParams();
    if (filtros.q) sp.set('q', filtros.q);
    if (filtros.estado) sp.set('estado', filtros.estado);
    if (filtros.programaId) sp.set('programaId', String(filtros.programaId));
    if (filtros.nivel) sp.set('nivel', filtros.nivel);
    if (filtros.homologacion) sp.set('homologacion', filtros.homologacion);
    if (page > 1) sp.set('page', String(page));
    const query = sp.toString();
    return query ? `/admisiones?${query}` : '/admisiones';
  };

  const stats: Array<{
    label: string;
    value: number;
    accent: string;
    filtro?: { estado?: EstadoInscripcion; homologacion?: 'si' };
  }> = [
    { label: 'Total', value: data.stats.total, accent: 'bg-brand-purple text-white' },
    {
      label: 'Enviadas',
      value: data.stats.porEstado.enviada,
      accent: 'bg-peach text-brand-orange-dark',
      filtro: { estado: 'enviada' },
    },
    {
      label: 'En revisión',
      value: data.stats.porEstado.en_revision,
      accent: 'bg-lavender-strong text-brand-purple',
      filtro: { estado: 'en_revision' },
    },
    {
      label: 'Aprobadas',
      value: data.stats.porEstado.aprobada,
      accent: 'bg-success-bg text-success-text',
      filtro: { estado: 'aprobada' },
    },
    {
      label: 'Rechazadas',
      value: data.stats.porEstado.rechazada,
      accent: 'bg-red-50 text-red-700',
      filtro: { estado: 'rechazada' },
    },
    {
      label: 'Homologación',
      value: data.stats.homologacion,
      accent: 'bg-white text-ink',
      filtro: { homologacion: 'si' },
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold leading-tight tracking-[-0.02em] text-ink">
            Inscripciones
          </h1>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Revisa y valida las inscripciones recibidas desde el formulario público.
          </p>
        </div>
        <span className="pill pill-lavender text-[10px]">
          {data.total} {data.total === 1 ? 'resultado' : 'resultados'}
        </span>
      </div>

      {/* Estadísticas */}
      <section aria-label="Resumen de inscripciones" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((stat) => {
          const contenido = (
            <div className="card flex h-full flex-col justify-between rounded-[18px] p-3.5 transition hover:border-brand-purple/25">
              <span className={cn('w-fit rounded-full px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.08em]', stat.accent)}>
                {stat.label}
              </span>
              <p className="mt-3 text-[24px] font-bold leading-none tracking-[-0.02em] text-ink">
                {stat.value}
              </p>
            </div>
          );
          if (!stat.filtro) return <div key={stat.label}>{contenido}</div>;
          const sp = new URLSearchParams();
          if (stat.filtro.estado) sp.set('estado', stat.filtro.estado);
          if (stat.filtro.homologacion) sp.set('homologacion', stat.filtro.homologacion);
          return (
            <Link key={stat.label} href={`/admisiones?${sp.toString()}`} className="block">
              {contenido}
            </Link>
          );
        })}
      </section>

      {/* Filtros */}
      <form
        method="GET"
        action="/admisiones"
        className="card grid gap-3 rounded-[22px] p-4 sm:grid-cols-2 lg:grid-cols-12 lg:items-end"
      >
        <div className="sm:col-span-2 lg:col-span-4">
          <label htmlFor="f-q" className="block text-[11px] font-semibold text-[#3a1a8c]">
            Buscar
          </label>
          <div className="relative mt-1">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="f-q"
              name="q"
              type="search"
              maxLength={100}
              defaultValue={filtros.q}
              placeholder="Radicado, nombre, documento o correo"
              className="form-input border-[#3a1a8c]/20 pl-9 text-[12.5px]"
            />
          </div>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="f-estado" className="block text-[11px] font-semibold text-[#3a1a8c]">
            Estado
          </label>
          <select
            id="f-estado"
            name="estado"
            defaultValue={filtros.estado}
            className="form-input mt-1 border-[#3a1a8c]/20 text-[12.5px]"
          >
            <option value="">Todos</option>
            {ESTADOS_INSCRIPCION.map((estado) => (
              <option key={estado} value={estado}>
                {ESTADO_LABEL[estado]}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="f-programa" className="block text-[11px] font-semibold text-[#3a1a8c]">
            Programa
          </label>
          <select
            id="f-programa"
            name="programaId"
            defaultValue={filtros.programaId ? String(filtros.programaId) : ''}
            className="form-input mt-1 border-[#3a1a8c]/20 text-[12.5px]"
          >
            <option value="">Todos</option>
            {data.programasFiltro.map((programa) => (
              <option key={programa.id} value={programa.id}>
                {programa.titulo}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-1">
          <label htmlFor="f-nivel" className="block text-[11px] font-semibold text-[#3a1a8c]">
            Nivel
          </label>
          <select
            id="f-nivel"
            name="nivel"
            defaultValue={filtros.nivel}
            className="form-input mt-1 border-[#3a1a8c]/20 text-[12.5px]"
          >
            <option value="">Todos</option>
            <option value="pregrado">Pregrado</option>
            <option value="posgrado">Posgrado</option>
            <option value="educacion_continua">Ed. continua</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="f-homologacion" className="block text-[11px] font-semibold text-[#3a1a8c]">
            Homologación
          </label>
          <select
            id="f-homologacion"
            name="homologacion"
            defaultValue={filtros.homologacion}
            className="form-input mt-1 border-[#3a1a8c]/20 text-[12.5px]"
          >
            <option value="">Todas</option>
            <option value="si">Requiere</option>
            <option value="no">No requiere</option>
          </select>
        </div>

        <div className="flex gap-2 sm:col-span-2 lg:col-span-4 lg:justify-end">
          <Link
            href="/admisiones"
            className="btn btn-secondary h-[42px] flex-1 justify-center rounded-[14px] px-4 text-[12px] lg:flex-none"
          >
            Limpiar
          </Link>
          <button
            type="submit"
            className="btn btn-primary h-[42px] flex-1 justify-center rounded-[14px] px-5 text-[12px] lg:flex-none"
          >
            <Search size={15} aria-hidden="true" />
            Buscar
          </button>
        </div>
      </form>

      {/* Resultados */}
      {data.items.length === 0 ? (
        <section className="card flex flex-col items-center justify-center rounded-[24px] px-6 py-12 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-lavender text-brand-purple">
            <Inbox size={22} aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-[15px] font-bold text-ink">
            No hay inscripciones con esos filtros
          </h2>
          <p className="mt-1 max-w-[360px] text-[11.5px] leading-relaxed text-muted">
            Ajusta la búsqueda o limpia los filtros para ver todas las
            inscripciones recibidas.
          </p>
        </section>
      ) : (
        <>
          {/* Tabla escritorio */}
          <div className="card hidden overflow-hidden rounded-[22px] lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-app-bg text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                    <th className="px-4 py-3">Radicado</th>
                    <th className="px-4 py-3">Aspirante</th>
                    <th className="px-4 py-3">Programa</th>
                    <th className="px-4 py-3">Modalidad</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Registro</th>
                    <th className="px-4 py-3" aria-label="Acciones" />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id} className="border-b border-line/70 text-[12px] last:border-b-0 hover:bg-lavender/30">
                      <td className="whitespace-nowrap px-4 py-3">
                        <Link
                          href={`/admisiones/${item.id}`}
                          className="font-bold text-brand-purple underline-offset-2 hover:underline"
                        >
                          {item.numeroRadicado ?? 'Sin radicado'}
                        </Link>
                        {item.requiereHomologacion ? (
                          <span className="mt-1 block text-[9.5px] font-semibold text-brand-orange-dark">
                            Requiere homologación
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink">{nombreCompleto(item)}</p>
                        <p className="mt-0.5 text-[10.5px] text-muted">{item.correo}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="max-w-[230px] font-medium leading-snug text-ink">
                          {item.programaTitulo ?? 'Sin programa (histórica)'}
                        </p>
                        <p className="mt-0.5 text-[10px] text-muted">
                          {item.programaNivel ? NIVEL_LABEL[item.programaNivel] ?? item.programaNivel : '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-muted">{item.modalidad ?? '—'}</td>
                      <td className="px-4 py-3">
                        <span className={cn('pill text-[9.5px]', ESTADO_PILL[item.estado])}>
                          {ESTADO_LABEL[item.estado]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[11px] text-muted">
                        {fecha(item.creadaEn)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admisiones/${item.id}`}
                          className="inline-flex items-center gap-1 rounded-full bg-lavender px-3 py-1.5 text-[11px] font-semibold text-brand-purple transition hover:bg-lavender-strong"
                        >
                          Revisar
                          <ArrowRight size={12} aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tarjetas móvil */}
          <div className="grid gap-3 lg:hidden">
            {data.items.map((item) => (
              <Link
                key={item.id}
                href={`/admisiones/${item.id}`}
                className="card block rounded-[20px] p-4 transition active:scale-[0.995]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold leading-snug text-ink">
                      {nombreCompleto(item)}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-muted">{item.correo}</p>
                  </div>
                  <span className={cn('pill shrink-0 text-[9px]', ESTADO_PILL[item.estado])}>
                    {ESTADO_LABEL[item.estado]}
                  </span>
                </div>
                <p className="mt-2 text-[11.5px] font-semibold text-brand-purple">
                  {item.numeroRadicado ?? 'Sin radicado'}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-muted">
                  {item.programaTitulo ?? 'Sin programa (histórica)'} · {item.modalidad ?? '—'}
                </p>
                <div className="mt-2 flex items-center justify-between text-[10px] text-muted">
                  <span>{fecha(item.creadaEn)}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-brand-purple">
                    Revisar <ArrowRight size={11} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {/* Paginación */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-muted">
              Mostrando {(data.page - 1) * data.perPage + 1}–
              {Math.min(data.page * data.perPage, data.total)} de {data.total}
            </p>
            {data.totalPages > 1 ? (
              <nav aria-label="Paginación de inscripciones" className="flex items-center gap-1.5">
                {data.page > 1 ? (
                  <Link
                    href={urlPagina(data.page - 1)}
                    className="btn btn-secondary h-9 rounded-[12px] px-3 text-[11.5px]"
                  >
                    <ChevronLeft size={14} aria-hidden="true" />
                    Anterior
                  </Link>
                ) : (
                  <span className="btn btn-secondary pointer-events-none h-9 rounded-[12px] px-3 text-[11.5px] opacity-40">
                    <ChevronLeft size={14} aria-hidden="true" />
                    Anterior
                  </span>
                )}
                <span className="px-2 text-[11px] font-semibold text-ink">
                  {data.page} / {data.totalPages}
                </span>
                {data.page < data.totalPages ? (
                  <Link
                    href={urlPagina(data.page + 1)}
                    className="btn btn-secondary h-9 rounded-[12px] px-3 text-[11.5px]"
                  >
                    Siguiente
                    <ChevronRight size={14} aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="btn btn-secondary pointer-events-none h-9 rounded-[12px] px-3 text-[11.5px] opacity-40">
                    Siguiente
                    <ChevronRight size={14} aria-hidden="true" />
                  </span>
                )}
              </nav>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
