/**
 * Plantilla de correo: confirmación de inscripción con TODOS los datos del
 * formulario, valor de inscripción, cuenta de pago y requisitos.
 *
 * Se genera en servidor; los valores se escapan antes de insertarlos en HTML.
 */

import { CONFIG_INSCRIPCION } from '@/lib/admision/config';

export interface DatosCorreoInscripcion {
  radicado: string;
  fechaInscripcion: Date | string | null;
  programa: {
    titulo: string;
    nivel: string;
    facultad: string | null;
    modalidad: string;
    duracion: string | null;
    creditos: number | null;
  };
  persona: {
    primerNombre: string;
    segundoNombre: string | null;
    primerApellido: string;
    segundoApellido: string | null;
    tipoDocumento: string;
    numeroDocumento: string;
    fechaExpedicionDocumento: string | null;
    municipioExpedicion: string | null;
    fechaNacimiento: string;
    municipioNacimiento: string | null;
    sexoBiologico: string;
    genero: string;
  };
  contacto: {
    correo: string;
    celularPrincipal: string;
    celularAdicional: string;
    parentescoContacto: string;
    direccionResidencia: string;
    municipioResidencia: string | null;
  };
  requiereHomologacion: boolean;
  consentimientoAceptadoEn: Date | string | null;
}

export interface CorreoArmado {
  subject: string;
  html: string;
  text: string;
}

const NIVEL_LABEL: Record<string, string> = {
  pregrado: 'Pregrado',
  posgrado: 'Posgrado',
  educacion_continua: 'Educación continua',
};

const FECHA_HORA = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'America/Bogota',
});

const FECHA_DIA = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

function escaparHtml(valor: string): string {
  return valor
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fechaHora(valor: Date | string | null): string {
  if (!valor) return '—';
  const fecha = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(fecha.getTime()) ? '—' : FECHA_HORA.format(fecha);
}

function fechaDia(valor: string | null): string {
  if (!valor) return '—';
  const fecha = new Date(`${valor}T00:00:00Z`);
  return Number.isNaN(fecha.getTime()) ? valor : FECHA_DIA.format(fecha);
}

/** Fila de tabla HTML para el correo. */
function filaHtml(etiqueta: string, valor: string): string {
  return `<tr>
    <td style="padding:7px 0;border-bottom:1px solid #ede8f5;font-size:12px;color:#756f80;vertical-align:top;width:42%;">${escaparHtml(
      etiqueta,
    )}</td>
    <td style="padding:7px 0;border-bottom:1px solid #ede8f5;font-size:12.5px;color:#191423;font-weight:bold;text-align:right;vertical-align:top;">${escaparHtml(
      valor || '—',
    )}</td>
  </tr>`;
}

function seccionHtml(titulo: string, filas: string): string {
  return `<tr>
    <td style="padding:22px 28px 0 28px;">
      <h2 style="margin:0 0 8px 0;font-size:14px;letter-spacing:0.4px;color:#3b1e8a;text-transform:uppercase;">${escaparHtml(
        titulo,
      )}</h2>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${filas}</table>
    </td>
  </tr>`;
}

export function construirCorreoInscripcionRecibida(
  datos: DatosCorreoInscripcion,
): CorreoArmado {
  const c = CONFIG_INSCRIPCION;
  const p = datos.persona;
  const k = datos.contacto;
  const programa = datos.programa;

  const nombreCompleto = [
    p.primerNombre,
    p.segundoNombre,
    p.primerApellido,
    p.segundoApellido,
  ]
    .filter(Boolean)
    .join(' ');

  const filasPrograma = [
    filaHtml('Programa', programa.titulo),
    filaHtml('Nivel', NIVEL_LABEL[programa.nivel] ?? programa.nivel),
    filaHtml('Facultad', programa.facultad ?? '—'),
    filaHtml('Modalidad', programa.modalidad),
    filaHtml('Duración', programa.duracion ?? '—'),
    filaHtml('Créditos', programa.creditos ? String(programa.creditos) : '—'),
  ].join('');

  const filasPersonales = [
    filaHtml('Nombre completo', nombreCompleto),
    filaHtml('Tipo de documento', p.tipoDocumento),
    filaHtml('Número de documento', p.numeroDocumento),
    filaHtml(
      'Expedición del documento',
      `${fechaDia(p.fechaExpedicionDocumento)} · ${p.municipioExpedicion ?? '—'}`,
    ),
    filaHtml(
      'Lugar y fecha de nacimiento',
      `${p.municipioNacimiento ?? '—'} · ${fechaDia(p.fechaNacimiento)}`,
    ),
    filaHtml('Sexo biológico', p.sexoBiologico),
    filaHtml('Género', p.genero),
  ].join('');

  const filasContacto = [
    filaHtml('Correo electrónico', k.correo),
    filaHtml('Celular (Colombia)', k.celularPrincipal),
    filaHtml(
      'Celular adicional',
      `${k.celularAdicional} · ${k.parentescoContacto}`,
    ),
    filaHtml('Dirección de residencia', k.direccionResidencia),
    filaHtml('Ciudad de residencia', k.municipioResidencia ?? '—'),
  ].join('');

  const filasProceso = [
    filaHtml(
      'Proceso',
      datos.requiereHomologacion
        ? 'Requiere proceso de homologación'
        : 'Estudiante de proceso regular',
    ),
    filaHtml('Autorización de datos', `Aceptada el ${fechaHora(datos.consentimientoAceptadoEn)}`),
  ].join('');

  const requisitosHtml = c.requisitos
    .map(
      (requisito) =>
        `<li style="margin:0 0 7px 0;color:#4b4459;font-size:12.5px;line-height:1.55;">${escaparHtml(
          requisito,
        )}</li>`,
    )
    .join('');

  const subject = `Recibimos tu inscripción · Radicado ${datos.radicado}`;

  const html = `<!doctype html>
<html lang="es">
  <body style="margin:0;padding:0;background:#f7f4fb;font-family:Arial,Helvetica,sans-serif;color:#191423;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f4fb;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #ede8f5;">
            <tr>
              <td style="background:linear-gradient(135deg,#432296,#31167b);padding:28px 28px 24px 28px;color:#ffffff;">
                <p style="margin:0;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:rgba(255,255,255,0.7);">Universidad Autónoma del Cauca · Admisiones</p>
                <h1 style="margin:10px 0 6px 0;font-size:24px;line-height:1.25;">¡Recibimos tu inscripción, ${escaparHtml(
                  p.primerNombre,
                )}!</h1>
                <p style="margin:0;font-size:13px;line-height:1.6;color:rgba(255,255,255,0.85);">Tu solicitud quedó registrada correctamente en Mi Uniautónoma. Abajo encuentras el resumen completo de los datos que ingresaste.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:22px 28px 0 28px;">
                <p style="margin:0 0 4px 0;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#756f80;">Número de radicado</p>
                <p style="margin:0 0 4px 0;font-size:26px;font-weight:bold;color:#3b1e8a;letter-spacing:0.5px;">${escaparHtml(
                  datos.radicado,
                )}</p>
                <p style="margin:0;font-size:12px;color:#756f80;">Fecha de inscripción: ${escaparHtml(
                  fechaHora(datos.fechaInscripcion),
                )}</p>
              </td>
            </tr>
            ${seccionHtml('Programa académico', filasPrograma)}
            ${seccionHtml('Datos personales', filasPersonales)}
            ${seccionHtml('Residencia y contacto', filasContacto)}
            ${seccionHtml('Proceso', filasProceso)}
            <tr>
              <td style="padding:22px 28px 0 28px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff0ea;border-radius:14px;padding:16px 18px;">
                  <tr>
                    <td>
                      <p style="margin:0 0 4px 0;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#e24822;">Pago de derechos de inscripción</p>
                      <p style="margin:0 0 8px 0;font-size:22px;font-weight:bold;color:#191423;">${escaparHtml(
                        c.montoFormateado,
                      )} <span style="font-size:11px;font-weight:normal;color:#756f80;">M/Cte (${escaparHtml(
                        c.moneda,
                      )})</span></p>
                      <p style="margin:0;font-size:13px;line-height:1.6;color:#4b4459;">
                        <strong style="color:#191423;">${escaparHtml(c.banco)}</strong><br />
                        ${escaparHtml(c.tipoCuenta)}<br />
                        Número de cuenta: <strong style="color:#191423;">${escaparHtml(
                          c.numeroCuenta,
                        )}</strong>
                      </p>
                      <p style="margin:16px 0 0 0;">
                        <a href="${escaparHtml(
                          c.urlPagoWompi,
                        )}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#f2542d;color:#ffffff;text-decoration:none;font-size:13px;font-weight:bold;padding:12px 22px;border-radius:10px;">Pagar inscripción con Wompi</a>
                      </p>
                      <p style="margin:10px 0 0 0;font-size:11.5px;line-height:1.5;color:#756f80;">
                        También puedes pagar en línea desde este enlace:<br />
                        <a href="${escaparHtml(
                          c.urlPagoWompi,
                        )}" target="_blank" rel="noopener noreferrer" style="color:#3b1e8a;word-break:break-all;">${escaparHtml(
                          c.urlPagoWompi,
                        )}</a>
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:22px 28px 0 28px;">
                <h2 style="margin:0 0 8px 0;font-size:14px;letter-spacing:0.4px;color:#3b1e8a;text-transform:uppercase;">Requisitos de inscripción</h2>
                <ul style="margin:0;padding:0 0 0 18px;">${requisitosHtml}</ul>
                <p style="margin:12px 0 0 0;font-size:12px;line-height:1.6;color:#756f80;">${escaparHtml(
                  c.notaDocumentos,
                )}</p>
                <p style="margin:14px 0 0 0;font-size:12px;line-height:1.6;color:#4b4459;">
                  Consulta más información en
                  <a href="${escaparHtml(
                    c.urlPreguntasFrecuentes,
                  )}" style="color:#3b1e8a;font-weight:bold;">preguntas frecuentes de admisiones</a>.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 28px 24px 28px;">
                <p style="margin:0;font-size:11px;line-height:1.6;color:#756f80;">Este es un mensaje automático de Mi Uniautónoma. La Universidad revisará tu inscripción y se comunicará contigo al correo registrado.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `¡Recibimos tu inscripción, ${p.primerNombre}!`,
    '',
    `Número de radicado: ${datos.radicado}`,
    `Fecha de inscripción: ${fechaHora(datos.fechaInscripcion)}`,
    '',
    'PROGRAMA ACADÉMICO',
    `- Programa: ${programa.titulo}`,
    `- Nivel: ${NIVEL_LABEL[programa.nivel] ?? programa.nivel}`,
    `- Facultad: ${programa.facultad ?? '—'}`,
    `- Modalidad: ${programa.modalidad}`,
    `- Duración: ${programa.duracion ?? '—'}`,
    `- Créditos: ${programa.creditos ?? '—'}`,
    '',
    'DATOS PERSONALES',
    `- Nombre completo: ${nombreCompleto}`,
    `- Tipo de documento: ${p.tipoDocumento}`,
    `- Número de documento: ${p.numeroDocumento}`,
    `- Expedición del documento: ${fechaDia(p.fechaExpedicionDocumento)} · ${
      p.municipioExpedicion ?? '—'
    }`,
    `- Lugar y fecha de nacimiento: ${p.municipioNacimiento ?? '—'} · ${fechaDia(
      p.fechaNacimiento,
    )}`,
    `- Sexo biológico: ${p.sexoBiologico}`,
    `- Género: ${p.genero}`,
    '',
    'RESIDENCIA Y CONTACTO',
    `- Correo electrónico: ${k.correo}`,
    `- Celular (Colombia): ${k.celularPrincipal}`,
    `- Celular adicional: ${k.celularAdicional} · ${k.parentescoContacto}`,
    `- Dirección de residencia: ${k.direccionResidencia}`,
    `- Ciudad de residencia: ${k.municipioResidencia ?? '—'}`,
    '',
    'PROCESO',
    `- ${datos.requiereHomologacion ? 'Requiere proceso de homologación' : 'Estudiante de proceso regular'}`,
    `- Autorización de datos: Aceptada el ${fechaHora(datos.consentimientoAceptadoEn)}`,
    '',
    'PAGO DE DERECHOS DE INSCRIPCIÓN',
    `Valor: ${c.montoFormateado} M/Cte (${c.moneda})`,
    `${c.banco} · ${c.tipoCuenta}`,
    `Número de cuenta: ${c.numeroCuenta}`,
    `Pagar inscripción con Wompi: ${c.urlPagoWompi}`,
    '',
    'REQUISITOS DE INSCRIPCIÓN',
    ...c.requisitos.map((requisito) => `- ${requisito}`),
    '',
    c.notaDocumentos,
    '',
    `Más información: ${c.urlPreguntasFrecuentes}`,
  ].join('\n');

  return { subject, html, text };
}
