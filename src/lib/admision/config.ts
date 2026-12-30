/**
 * Datos oficiales del proceso de inscripción (fuente única para UI, correos y panel).
 *
 * El monto y el link de pago se asignan en el BACKEND mediante variables de
 * entorno (no se reciben del cliente ni se leen de campos del formulario):
 * - INSCRIPCION_MONTO: entero positivo en pesos colombianos (por defecto 52500).
 * - WOMPI_PAYMENT_URL: link de Wompi (solo https://*.wompi.co; por defecto el de pruebas).
 *
 * Así se evita manipulación del precio o inyección de enlaces desde el navegador.
 * En la confirmación de pagos con Wompi (webhook) se deberá validar que el monto
 * y la moneda coincidan con CONFIG_INSCRIPCION.
 */

const MONTO_POR_DEFECTO = 52_500;
const WOMPI_URL_POR_DEFECTO = 'https://checkout.wompi.co/l/VPOS_3m7ivJ';

function formatearCOP(monto: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  })
    .format(monto)
    .replace(/\s+/g, '');
}

function resolverMonto(): number {
  const crudo = process.env.INSCRIPCION_MONTO?.trim();
  if (!crudo) return MONTO_POR_DEFECTO;
  if (!/^\d{1,9}$/.test(crudo)) {
    console.warn('[Admisión] INSCRIPCION_MONTO inválido; se usa el monto por defecto.');
    return MONTO_POR_DEFECTO;
  }
  const monto = Number(crudo);
  return Number.isSafeInteger(monto) && monto > 0 ? monto : MONTO_POR_DEFECTO;
}

function resolverUrlWompi(): string {
  const crudo =
    process.env.WOMPI_PAYMENT_URL?.trim() ||
    process.env.NEXT_PUBLIC_WOMPI_PAYMENT_URL?.trim() ||
    WOMPI_URL_POR_DEFECTO;
  try {
    const url = new URL(crudo);
    const hostValido =
      url.hostname === 'wompi.co' || url.hostname.endsWith('.wompi.co');
    if (url.protocol === 'https:' && hostValido) {
      return url.toString();
    }
  } catch {
    // cae al valor por defecto
  }
  console.warn('[Admisión] WOMPI_PAYMENT_URL inválido; se usa el link de Wompi por defecto.');
  return WOMPI_URL_POR_DEFECTO;
}

export interface PagoInfo {
  monto: number;
  montoFormateado: string;
  moneda: string;
  banco: string;
  tipoCuenta: string;
  numeroCuenta: string;
  pasarelaPago: string;
  urlPagoWompi: string;
  urlPreguntasFrecuentes: string;
  requisitos: readonly string[];
  notaDocumentos: string;
}

const MONTO = resolverMonto();
const MONTO_FORMATEADO = formatearCOP(MONTO);

export const CONFIG_INSCRIPCION: PagoInfo = {
  monto: MONTO,
  montoFormateado: MONTO_FORMATEADO,
  moneda: 'COP',
  banco: 'Banco de Occidente',
  tipoCuenta: 'Cuenta de ahorros',
  numeroCuenta: '04187381-1',
  pasarelaPago: 'Wompi',
  urlPagoWompi: resolverUrlWompi(),
  urlPreguntasFrecuentes:
    'https://portal.uniautonoma.edu.co/admisiones/preguntas-frecuentes/',
  requisitos: [
    'Fotocopia ampliada del documento de identidad.',
    'Pruebas ICFES: 32 puntos en promedio si las presentaron a partir del año 2000 o 220 puntos si las presentaron antes de ese año.',
    'Fotocopia del diploma de bachiller.',
    'Una (1) fotografía en fondo blanco (3×4).',
    `Recibo de consignación de los derechos de inscripción por valor de ${MONTO_FORMATEADO} M/Cte.`,
  ],
  notaDocumentos:
    'Después de pagar la inscripción se solicitan los documentos para validar la matrícula.',
};
