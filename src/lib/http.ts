/**
 * Origen público real de la petición. En local es http://localhost:3100; detrás
 * de un túnel (VS Code Dev Tunnels, proxy inverso) usa los encabezados
 * reenviados para no redirigir al teléfono hacia localhost.
 */
export function getRequestOrigin(request: Request): string {
  let fallbackProto = "http";
  try {
    fallbackProto = new URL(request.url).protocol.replace(":", "");
  } catch {
    // Sin URL válida: se usa http como último recurso.
  }

  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  const proto = forwardedProto || fallbackProto;

  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  let host = forwardedHost || request.headers.get("host")?.trim() || "";

  if (host) {
    if (proto === "https" && host.endsWith(":443")) {
      host = host.slice(0, -4);
    } else if (proto === "http" && host.endsWith(":80")) {
      host = host.slice(0, -3);
    }
    return `${proto}://${host}`;
  }

  const origin = request.headers.get("origin");
  if (origin && /^https?:\/\//i.test(origin)) {
    return origin.replace(/\/$/, "");
  }

  try {
    return new URL(request.url).origin;
  } catch {
    return "http://localhost:3000";
  }
}

/** Solo permite rutas internas relativas (evita open redirect). */
export function safeRedirectPath(
  value: string | null | undefined,
  fallback = "/",
): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }
  return value;
}

/** Verifica que un POST provenga del mismo origen (defensa CSRF). */
export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(getRequestOrigin(request)).origin;
  } catch {
    return false;
  }
}
