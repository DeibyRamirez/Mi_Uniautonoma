/**
 * Cliente de Resend (envío de correos transaccionales).
 *
 * Variables aceptadas:
 * - CORREO_CANAL: "resend" (si se especifica otro valor, el envío queda desactivado)
 * - RESEND_API_KEY
 * - CORREO_DESDE (o su alias EMAIL_FROM)
 * - EMAIL_REPLY_TO (opcional)
 *
 * Si no están configuradas, el envío se marca como no configurado y la cola
 * conserva los correos pendientes.
 */

import { Resend } from 'resend';

export interface EnviarCorreoInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EnviarCorreoResultado {
  ok: boolean;
  id?: string;
  error?: string;
}

let cliente: Resend | null = null;

function remitenteConfigurado(): string | undefined {
  return (
    process.env.CORREO_DESDE?.trim() ||
    process.env.EMAIL_FROM?.trim() ||
    undefined
  );
}

function canalSoportado(): boolean {
  const canal = process.env.CORREO_CANAL?.trim().toLowerCase();
  return !canal || canal === 'resend';
}

export function resendConfigurado(): boolean {
  return Boolean(
    canalSoportado() &&
      process.env.RESEND_API_KEY?.trim() &&
      remitenteConfigurado(),
  );
}

export async function enviarCorreo(
  input: EnviarCorreoInput,
): Promise<EnviarCorreoResultado> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = remitenteConfigurado();
  if (!canalSoportado() || !apiKey || !from) {
    return { ok: false, error: 'RESEND_NO_CONFIGURADO' };
  }

  if (!cliente) cliente = new Resend(apiKey);

  try {
    const { data, error } = await cliente.emails.send({
      from,
      to: [input.to],
      subject: input.subject,
      html: input.html,
      text: input.text,
      replyTo: process.env.EMAIL_REPLY_TO?.trim() || undefined,
    });

    if (error) {
      return { ok: false, error: error.message || 'Error de Resend' };
    }
    return { ok: true, id: data?.id };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Error enviando el correo',
    };
  }
}
