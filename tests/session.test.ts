import { describe, expect, it } from "vitest";
import {
  createDemoUser,
  decodeSession,
  encodeSession,
  isInstitutionalEmail,
  nameFromEmail,
} from "@/lib/session";
import { getAvatarLetter, getInitials } from "@/lib/utils";

describe("sesión de demostración", () => {
  it("solo acepta correos del dominio institucional", () => {
    expect(isInstitutionalEmail("ana.perez@uniautonoma.edu.co")).toBe(true);
    expect(isInstitutionalEmail("ANA@UNIAUTONOMA.EDU.CO")).toBe(true);
    expect(isInstitutionalEmail("ana@gmail.com")).toBe(false);
    expect(isInstitutionalEmail("ana@uniautonoma.edu.co.evil.com")).toBe(
      false,
    );
    expect(isInstitutionalEmail("sin-arroba")).toBe(false);
  });

  it("deriva un nombre legible a partir del correo", () => {
    expect(nameFromEmail("ana.perez@uniautonoma.edu.co")).toBe("Ana Perez");
    expect(nameFromEmail("deiby_ramirez@uniautonoma.edu.co")).toBe(
      "Deiby Ramirez",
    );
    expect(nameFromEmail("@uniautonoma.edu.co")).toBe("Estudiante Uniautónoma");
  });

  it("codifica y decodifica la sesión demo sin perder datos", () => {
    const user = createDemoUser("ana.perez@uniautonoma.edu.co");
    const decoded = decodeSession(encodeSession(user));
    expect(decoded).toEqual(user);
    expect(decodeSession("no-es-base64")).toBeNull();
    expect(decodeSession("")).toBeNull();
    expect(decodeSession(undefined)).toBeNull();
  });

  it("calcula iniciales para el avatar", () => {
    expect(getInitials("Deiby Ramírez")).toBe("DR");
    expect(getAvatarLetter("ana perez")).toBe("A");
    expect(getAvatarLetter("")).toBe("U");
  });
});
