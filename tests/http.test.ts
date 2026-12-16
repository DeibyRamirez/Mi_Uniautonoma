import { describe, expect, it } from "vitest";
import { getRequestOrigin } from "@/lib/http";

describe("origen público de la petición", () => {
  it("usa el host local cuando no hay proxy", () => {
    const request = new Request("http://localhost:3100/api/auth/login", {
      method: "POST",
      headers: { host: "localhost:3100" },
    });
    expect(getRequestOrigin(request)).toBe("http://localhost:3100");
  });

  it("respeta el túnel y quita el puerto 443 explícito", () => {
    const request = new Request(
      "https://abc-3100.use2.devtunnels.ms:443/api/auth/login",
      {
        method: "POST",
        headers: {
          host: "abc-3100.use2.devtunnels.ms:443",
          "x-forwarded-host": "abc-3100.use2.devtunnels.ms:443",
          "x-forwarded-proto": "https",
        },
      },
    );
    expect(getRequestOrigin(request)).toBe(
      "https://abc-3100.use2.devtunnels.ms",
    );
  });

  it("cae al encabezado Origin o a la URL si faltan los reenviados", () => {
    const request = new Request("http://internal:3000/api/auth/logout", {
      method: "POST",
      headers: { origin: "https://app.uniautonoma.edu.co" },
    });
    expect(getRequestOrigin(request)).toBe("https://app.uniautonoma.edu.co");
  });
});
