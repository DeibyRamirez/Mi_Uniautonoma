import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "./constants";
import { decodeSession, type DemoUser } from "./session";

/** Lee la sesión de demostración desde la cookie HttpOnly. */
export async function getCurrentUser(): Promise<DemoUser | null> {
  const cookieStore = await cookies();
  return decodeSession(cookieStore.get(SESSION_COOKIE)?.value);
}

/** Igual que getCurrentUser, pero redirige a /login si no hay sesión. */
export async function requireUser(): Promise<DemoUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
