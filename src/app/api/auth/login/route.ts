import { NextResponse } from "next/server";
import { getRequestOrigin } from "@/lib/http";
import {
  SESSION_COOKIE,
  createDemoUser,
  encodeSession,
  isInstitutionalEmail,
} from "@/lib/session";

/**
 * Acceso de demostración: valida el correo institucional y crea una sesión
 * temporal. No hay contraseña ni Google; se reemplazará por el flujo con NOVA.
 */
export async function POST(request: Request) {
  const origin = getRequestOrigin(request);
  const isHttps = origin.startsWith("https://");

  let email = "";
  try {
    const formData = await request.formData();
    email = String(formData.get("email") ?? "").trim().toLowerCase();
  } catch {
    return NextResponse.redirect(new URL("/login?error=email", origin), 303);
  }

  if (!isInstitutionalEmail(email)) {
    return NextResponse.redirect(new URL("/login?error=email", origin), 303);
  }

  const user = createDemoUser(email);
  const response = NextResponse.redirect(new URL("/", origin), 303);
  response.cookies.set({
    name: SESSION_COOKIE,
    value: encodeSession(user),
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
