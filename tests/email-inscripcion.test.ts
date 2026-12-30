import { describe, expect, it } from 'vitest';
import {
  construirCorreoInscripcionRecibida,
  type DatosCorreoInscripcion,
} from '@/lib/email/templates/inscripcion-recibida';

const DATOS: DatosCorreoInscripcion = {
  radicado: 'INS-2026-ABC123',
  fechaInscripcion: new Date('2026-12-29T15:30:00.000Z'),
  programa: {
    titulo: 'Ingeniería de Software y Computación',
    nivel: 'pregrado',
    facultad: 'Facultad de Ingeniería',
    modalidad: 'Presencial',
    duracion: '9 semestres',
    creditos: 157,
  },
  persona: {
    primerNombre: 'Ana',
    segundoNombre: 'María',
    primerApellido: 'Pérez',
    segundoApellido: 'Gómez',
    tipoDocumento: 'Tarjeta de Identidad',
    numeroDocumento: '1060123456',
    fechaExpedicionDocumento: '2023-05-10',
    municipioExpedicion: 'POPAYÁN · CAUCA',
    fechaNacimiento: '2007-05-14',
    municipioNacimiento: 'POPAYÁN · CAUCA',
    sexoBiologico: 'Femenino',
    genero: 'Femenino',
  },
  contacto: {
    correo: 'ana.perez@example.com',
    celularPrincipal: '3001234567',
    celularAdicional: '3129876543',
    parentescoContacto: 'Madre',
    direccionResidencia: 'Calle 5 # 10-20',
    municipioResidencia: 'POPAYÁN · CAUCA',
  },
  requiereHomologacion: true,
  consentimientoAceptadoEn: new Date('2026-12-29T15:29:00.000Z'),
};

describe('correo de inscripción recibida', () => {
  it('incluye radicado, todos los datos del formulario, pago y requisitos', () => {
    const correo = construirCorreoInscripcionRecibida(DATOS);
    expect(correo.subject).toContain('INS-2026-ABC123');

    for (const contenido of [correo.html, correo.text]) {
      expect(contenido).toContain('INS-2026-ABC123');
      expect(contenido).toContain('Ingeniería de Software y Computación');
      expect(contenido).toContain('Pregrado');
      expect(contenido).toContain('Facultad de Ingeniería');
      expect(contenido).toContain('Presencial');
      expect(contenido).toContain('9 semestres');
      expect(contenido).toContain('157');
      expect(contenido).toContain('Ana María Pérez Gómez');
      expect(contenido).toContain('Tarjeta de Identidad');
      expect(contenido).toContain('1060123456');
      expect(contenido).toContain('POPAYÁN · CAUCA');
      expect(contenido).toContain('Femenino');
      expect(contenido).toContain('ana.perez@example.com');
      expect(contenido).toContain('3001234567');
      expect(contenido).toContain('3129876543');
      expect(contenido).toContain('Madre');
      expect(contenido).toContain('Calle 5 # 10-20');
      expect(contenido).toContain('Requiere proceso de homologación');
      expect(contenido).toContain('$52.500');
      expect(contenido).toContain('Banco de Occidente');
      expect(contenido).toContain('04187381-1');
      expect(contenido).toContain('ICFES');
      expect(contenido).toContain('diploma de bachiller');
      expect(contenido).toContain('fotografía en fondo blanco');
      expect(contenido).toContain('preguntas-frecuentes');
      expect(contenido).toContain('Pagar inscripción con Wompi');
      expect(contenido).toContain('https://checkout.wompi.co/l/VPOS_3m7ivJ');
    }
  });

  it('escapa HTML en los campos para evitar XSS en el correo', () => {
    const correo = construirCorreoInscripcionRecibida({
      ...DATOS,
      persona: {
        ...DATOS.persona,
        primerNombre: '<script>alert(1)</script>',
      },
      contacto: {
        ...DATOS.contacto,
        direccionResidencia: 'Calle <b>1</b> & 2',
      },
    });
    expect(correo.html).not.toContain('<script>alert(1)</script>');
    expect(correo.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(correo.html).toContain('Calle &lt;b&gt;1&lt;/b&gt; &amp; 2');
  });
});
