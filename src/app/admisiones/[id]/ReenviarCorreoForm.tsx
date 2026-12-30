'use client';

import { useActionState } from 'react';
import { Mail } from 'lucide-react';
import {
  reenviarCorreoInscripcion,
  type ReenvioCorreoState,
} from '../actions';

const ESTADO_INICIAL: ReenvioCorreoState = { status: 'idle' };

export default function ReenviarCorreoForm({
  inscripcionId,
  pendiente,
  existe,
}: {
  inscripcionId: string;
  pendiente: boolean;
  existe: boolean;
}) {
  const [state, formAction, isPending] = useActionState(
    reenviarCorreoInscripcion,
    ESTADO_INICIAL,
  );

  return (
    <form action={formAction} className="mt-3 space-y-2">
      <input type="hidden" name="id" value={inscripcionId} />
      <button
        type="submit"
        disabled={isPending || pendiente}
        className="btn btn-secondary h-10 w-full justify-center rounded-[12px] text-[12px] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Mail size={15} aria-hidden="true" />
        {isPending
          ? 'Encolando…'
          : pendiente
            ? 'Correo pendiente en cola'
            : existe
              ? 'Reenviar correo'
              : 'Encolar correo'}
      </button>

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
    </form>
  );
}
