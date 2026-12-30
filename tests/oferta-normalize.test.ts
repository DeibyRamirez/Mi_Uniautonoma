import { describe, expect, it } from "vitest";
import { normalizarOferta } from "@/lib/oferta/normalize";
import { respuestaProgramasSchema } from "@/lib/oferta/validation";

const CARRERA_BASE = {
  _id: "68f01b83144b6d49ae7cdd0b",
  codigoCu: "CU027",
  codigoSnies: "19828",
  titulo: "Administración de Empresas",
  nivel: "Pregrado",
  tipo: "Profesional",
  facultad: "Facultad de Ciencias Administrativas, Contables y Económicas",
  modalidad: "Presencial",
  modalidades: ["Presencial"],
  duracion: "9 semestres",
  creditos: 175,
  sede: "Popayán",
  municipio: "Popayán",
  departamento: "Cauca",
  resolucion: "9941",
  fechaResolucion: "2020-06-17",
  costoMatricula: 3536000,
  activo: true,
  estadoSnies: "Activo",
  imagen: "http://localhost:3000/Carreras/administracion.png",
  imagenR: "administracion.png",
  descripcion: "Formación para la dirección.",
  videoUrl: null,
  updatedAt: "2026-11-04T23:39:43.704Z",
};

const PAYLOAD = {
  success: true,
  cantidad: 2,
  version: "2026-2",
  institucion: "Corporación Universitaria Autónoma del Cauca",
  generadoEn: "2026-11-04T23:39:43.704Z",
  fuente: ["docs/Programas.xlsx"],
  carreras: [
    CARRERA_BASE,
    {
      ...CARRERA_BASE,
      _id: "f4eff86ffec2e6b7ef02f882",
      codigoCu: "CU034",
      codigoSnies: "103738",
      titulo: "Especialización en Proyectos de Desarrollo",
      nivel: "Posgrado",
      tipo: "Especialización",
      modalidad: "Presencial",
      modalidades: ["Presencial", "Virtual"],
      duracion: "2 semestres",
      creditos: 25,
      costoMatricula: null,
      descripcion: null,
      videoUrl: null,
      nota: "Dato de prueba",
    },
  ],
};

describe("normalización de la oferta académica", () => {
  it("valida el contrato y normaliza carreras, modalidades y semestres", () => {
    const parsed = respuestaProgramasSchema.safeParse(PAYLOAD);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const oferta = normalizarOferta(parsed.data);
    expect(oferta.version).toBe("2026-2");
    expect(oferta.programas).toHaveLength(2);
    expect(oferta.hashPayload).toMatch(/^[a-f0-9]{64}$/);

    const posgrado = oferta.programas.find((p) => p.codigoCu === "CU034");
    expect(posgrado?.nivel).toBe("posgrado");
    expect(posgrado?.semestres).toBe(2);
    expect(posgrado?.modalidades).toEqual(["Presencial", "Virtual"]);
    expect(posgrado?.costoMatricula).toBeNull();
    expect(posgrado?.nota).toBe("Dato de prueba");

    const pregrado = oferta.programas.find((p) => p.codigoCu === "CU027");
    expect(pregrado?.nivel).toBe("pregrado");
    expect(pregrado?.semestres).toBe(9);
    expect(pregrado?.costoMatricula).toBe("3536000.00");
    expect(pregrado?.activoApi).toBe(true);
  });

  it("es idempotente: el mismo contenido produce el mismo hash", () => {
    const parsed = respuestaProgramasSchema.parse(PAYLOAD);
    const a = normalizarOferta(parsed);
    const b = normalizarOferta(parsed);
    expect(a.hashPayload).toBe(b.hashPayload);
    expect(a.programas[0].contenidoHash).toBe(b.programas[0].contenidoHash);

    const cambiado = normalizarOferta({
      ...parsed,
      carreras: [
        { ...PAYLOAD.carreras[0], costoMatricula: 4000000 },
        PAYLOAD.carreras[1],
      ],
    });
    expect(cambiado.hashPayload).not.toBe(a.hashPayload);
    expect(cambiado.programas[0].contenidoHash).not.toBe(a.programas[0].contenidoHash);
  });

  it("rechaza cantidad inconsistente, códigos duplicados y nivel desconocido", () => {
    const parsed = respuestaProgramasSchema.parse(PAYLOAD);
    expect(() => normalizarOferta({ ...parsed, cantidad: 3 })).toThrow(/declaró/);
    expect(() =>
      normalizarOferta({ ...parsed, carreras: [parsed.carreras[0], parsed.carreras[0]] }),
    ).toThrow(/duplicado/);
    expect(() =>
      normalizarOferta({
        ...parsed,
        carreras: [
          { ...parsed.carreras[0], nivel: "Doctorado raro" },
          parsed.carreras[1],
        ],
      }),
    ).toThrow(/nivel/i);
  });

  it("rechaza respuestas inválidas con Zod", () => {
    expect(respuestaProgramasSchema.safeParse({ success: true }).success).toBe(false);
    expect(
      respuestaProgramasSchema.safeParse({
        ...PAYLOAD,
        carreras: [{ ...CARRERA_BASE, modalidades: [] }],
      }).success,
    ).toBe(false);
  });
});
