import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/constants";

const PUBLIC_PATHS = ["/login", "/offline"];

/**
 * Protege las rutas de la aplicación con la sesión de demostración.
 * El login real (NOVA JWT) se conectará reemplazando la validación de la cookie.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  const isPublic = PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  if (!hasSession && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|icons|images|sw\\.js|manifest\\.webmanifest|favicon\\.ico|icon\\.png|robots\\.txt|sitemap\\.xml).*)",
  ],
};
