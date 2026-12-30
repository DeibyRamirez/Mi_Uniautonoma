'use client';

import { useActionState } from 'react';
import {
  ESTADO_LABEL,
  ESTADOS_REVISION,
} from '@/lib/admision/estados';
import { actualizarEstadoInscripcion, type RevisionState } from '../actions';

const ESTADO_INICIAL: RevisionState = { status: 'idle' };

export default function RevisionForm({
  id,
  estado,
  observaciones,
}: {
  id: string;
  estado: string;
  observaciones: string | null;
}) {
  const [state, formAction, isPending] = useActionState(
    actualizarEstadoInscripcion,
    ESTADO_INICIAL,
  );
  const estadoInicial = (ESTADOS_REVISION as readonly string[]).includes(estado)
    ? estado
    : 'en_revision';

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="id" value={id} />

      <div>
        <label
          htmlFor="estado-revision"
          className="block text-[11px] font-semibold text-[#3a1a8c]"
        >
          Estado de la inscripción
        </label>
        <select
          id="estado-revision"
          name="estado"
          defaultValue={estadoInicial}
          className="form-input mt-1 border-[#3a1a8c]/20 text-[12.5px]"
        >
          {ESTADOS_REVISION.map((opcion) => (
            <option key={opcion} value={opcion}>
              {ESTADO_LABEL[opcion]}
            </option>
          ))}
        </select>
        <p className="mt-1 text-[10px] leading-snug text-muted">
          Al guardar se registra quién revisó y la fecha en la auditoría.
        </p>
      </div>

      <div>
        <label
          htmlFor="observaciones-revision"
          className="block text-[11px] font-semibold text-[#3a1a8c]"
        >
          Observaciones de revisión
        </label>
        <textarea
          id="observaciones-revision"
          name="observaciones"
          rows={4}
          maxLength={1000}
          defaultValue={observaciones ?? ''}
          placeholder="Notas internas sobre la validación de la información..."
          className="form-input mt-1 resize-y border-[#3a1a8c]/20 text-[12.5px]"
        />
        <p className="mt-1 text-[10px] text-muted">Máximo 1.000 caracteres.</p>
      </div>

      {state.status === 'success' && state.message ? (
        <p
          role="status"
          className="rounded-[12px] border border-success-text/30 bg-success-bg px-3 py-2 text-[11.5px] font-medium text-success-text"
        >
          {state.message}
        </p>
      ) : null}
      {state.status === 'error' && state.message ? (
        <p
          role="alert"
          className="rounded-[12px] border border-brand-orange/40 bg-brand-orange/10 px-3 py-2 text-[11.5px] font-medium text-brand-orange-dark"
        >
          {state.message}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="btn btn-primary h-[42px] w-full justify-center rounded-[14px] text-[12.5px] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isPending ? 'Guardando…' : 'Guardar revisión'}
      </button>
    </form>
  );
}
