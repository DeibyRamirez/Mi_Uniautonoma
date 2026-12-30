import { describe, expect, it } from "vitest";
import {
  SERVICE_SLUGS,
  SERVICES,
  getService,
  getServiceDomain,
  siteConfig,
} from "@/lib/links";

describe("registro central de enlaces", () => {
  it("expone los servicios externos activos (sin DataSAE)", () => {
    expect([...SERVICE_SLUGS]).toEqual(["moodle", "nova", "biblioteca"]);
    for (const slug of SERVICE_SLUGS) {
      const service = SERVICES[slug];
      expect(service.name.length).toBeGreaterThan(2);
      expect(service.url.startsWith("https://")).toBe(true);
      expect(service.domain.length).toBeGreaterThan(4);
      expect(service.ctaLabel.startsWith("Abrir ")).toBe(true);
      expect(service.bullets.length).toBeGreaterThanOrEqual(3);
    }
    expect(getService("datasae")).toBeUndefined();
  });

  it("devuelve el servicio por slug y undefined si no existe", () => {
    expect(getService("moodle")?.name).toBe("Moodle");
    expect(getService("nova")?.name).toBe("NOVA");
    expect(getService("no-existe")).toBeUndefined();
  });

  it("conserva los deep links confirmados de NOVA", () => {
    expect(siteConfig.novaPqrsUrl).toContain("/pqrs");
    expect(siteConfig.novaHelpdeskUrl).toContain("/dashboard");
    expect(siteConfig.novaUrl.startsWith("https://")).toBe(true);
  });

  it("ya no expone configuración de DataSAE", () => {
    expect("datasaeUrl" in siteConfig).toBe(false);
    expect("datasaeCarnetUrl" in siteConfig).toBe(false);
  });

  it("extrae el dominio mostrado al usuario", () => {
    expect(getServiceDomain("https://nova.uniautonoma.edu.co/pqrs")).toBe(
      "nova.uniautonoma.edu.co",
    );
  });
});
