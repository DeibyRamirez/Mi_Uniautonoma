import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import { getAvatarLetter, getInitials } from "@/lib/utils";

describe("contraseñas", () => {
  it("genera un hash scrypt distinto por sal y lo verifica", async () => {
    const hash1 = await hashPassword("ClaveSegura123");
    const hash2 = await hashPassword("ClaveSegura123");
    expect(hash1).not.toBe(hash2);
    expect(hash1.startsWith("scrypt$")).toBe(true);
    expect(hash1).not.toContain("ClaveSegura123");
    expect(await verifyPassword("ClaveSegura123", hash1)).toBe(true);
    expect(await verifyPassword("OtraClave123", hash1)).toBe(false);
  });

  it("rechaza contraseñas cortas y hashes inválidos", async () => {
    await expect(hashPassword("corta")).rejects.toThrow();
    expect(await verifyPassword("ClaveSegura123", null)).toBe(false);
    expect(await verifyPassword("ClaveSegura123", "hash-invalido")).toBe(false);
    expect(await verifyPassword("ClaveSegura123", "scrypt$999999999$8$1$c2FsdA$aGFzaA")).toBe(false);
  });
});

describe("rate limit", () => {
  it("permite hasta el límite y luego bloquea", () => {
    resetRateLimit("test-key");
    expect(checkRateLimit("test-key", 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit("test-key", 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit("test-key", 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });
});

describe("utilidades de avatar", () => {
  it("calcula iniciales para el avatar", () => {
    expect(getInitials("Deiby Ramírez")).toBe("DR");
    expect(getAvatarLetter("ana perez")).toBe("A");
    expect(getAvatarLetter("")).toBe("U");
  });
});
