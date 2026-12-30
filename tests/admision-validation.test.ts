import { describe, expect, it } from "vitest";
import { inscripcionSchema } from "@/lib/admision/validation";

const VALIDA = {
  programaId: "1",
  modalidad: "Presencial",
  numeroDocumento: "1058932662",
  tipoDocumento: "Cédula de Ciudadanía",
  fechaExpedicionDocumento: "2023-05-10",
  municipioExpedicionId: "427",
  sexoBiologico: "masculino",
  genero: "Masculino",
  primerNombre: "Deiby",
  segundoNombre: "Alejandro",
  primerApellido: "Ramírez",
  segundoApellido: "Galvis",
  fechaNacimiento: "2005-08-13",
  municipioNacimientoId: "427",
  direccionResidencia: "Vereda San Bernardino",
  municipioResidenciaId: "427",
  celularPrincipal: "3117676493",
  celularAdicional: "3135325273",
  parentescoContacto: "Padre",
  correo: "DEIBY@GMAIL.COM",
  correoConfirmacion: "deiby@gmail.com",
  requiereHomologacion: false,
  consentimiento: true,
};

describe("validación de inscripción (campos ARIA)", () => {
  it("acepta una inscripción válida, normaliza correo y convierte ids", () => {
    const result = inscripcionSchema.safeParse(VALIDA);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.correo).toBe("deiby@gmail.com");
      expect(result.data.programaId).toBe(1);
      expect(result.data.municipioNacimientoId).toBe(427);
      expect(result.data.segundoNombre).toBe("Alejandro");
    }
  });

  it("rechaza correos que no coinciden", () => {
    const result = inscripcionSchema.safeParse({
      ...VALIDA,
      correoConfirmacion: "otro@example.com",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.correoConfirmacion).toBeDefined();
    }
  });

  it("rechaza XSS en nombres y correos inválidos", () => {
    expect(
      inscripcionSchema.safeParse({ ...VALIDA, primerNombre: "<script>alert(1)</script>" })
        .success,
    ).toBe(false);
    expect(
      inscripcionSchema.safeParse({ ...VALIDA, correo: "no-es-correo", correoConfirmacion: "no-es-correo" })
        .success,
    ).toBe(false);
  });

  it("valida fechas, consentimiento y sexo biológico", () => {
    expect(
      inscripcionSchema.safeParse({ ...VALIDA, fechaExpedicionDocumento: "2000-01-01" })
        .success,
    ).toBe(false);
    expect(
      inscripcionSchema.safeParse({ ...VALIDA, fechaNacimiento: "2999-01-01" }).success,
    ).toBe(false);
    expect(
      inscripcionSchema.safeParse({ ...VALIDA, consentimiento: false }).success,
    ).toBe(false);
    expect(
      inscripcionSchema.safeParse({ ...VALIDA, sexoBiologico: "otro" }).success,
    ).toBe(false);
  });

  it("exige programa y modalidad", () => {
    expect(
      inscripcionSchema.safeParse({ ...VALIDA, programaId: "", modalidad: "" }).success,
    ).toBe(false);
  });
});
