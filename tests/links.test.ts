import { describe, expect, it } from "vitest";
import {
  SERVICE_SLUGS,
  SERVICES,
  getService,
  getServiceDomain,
  siteConfig,
} from "@/lib/links";

describe("registro central de enlaces", () => {
  it("expone los tres servicios externos conectados en la base", () => {
    expect([...SERVICE_SLUGS]).toEqual(["moodle", "datasae", "nova"]);
    for (const slug of SERVICE_SLUGS) {
      const service = SERVICES[slug];
      expect(service.name.length).toBeGreaterThan(2);
      expect(service.url.startsWith("https://")).toBe(true);
      expect(service.domain.length).toBeGreaterThan(4);
      expect(service.ctaLabel.startsWith("Abrir ")).toBe(true);
      expect(service.bullets.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("devuelve el servicio por slug y undefined si no existe", () => {
    expect(getService("moodle")?.name).toBe("Moodle");
    expect(getService("datasae")?.name).toBe("DataSAE");
    expect(getService("no-existe")).toBeUndefined();
  });

  it("conserva los deep links confirmados de NOVA", () => {
    expect(siteConfig.novaPqrsUrl).toContain("/pqrs");
    expect(siteConfig.novaHelpdeskUrl).toContain("/dashboard");
    expect(siteConfig.novaUrl.startsWith("https://")).toBe(true);
  });

  it("el carnet cae a la raíz de DataSAE cuando no hay deep link propio", () => {
    expect(siteConfig.datasaeCarnetUrl.startsWith("https://")).toBe(true);
    expect(siteConfig.datasaeUrl).toContain("datasae.co");
  });

  it("extrae el dominio mostrado al usuario", () => {
    expect(getServiceDomain("https://nova.uniautonoma.edu.co/pqrs")).toBe(
      "nova.uniautonoma.edu.co",
    );
  });
});
