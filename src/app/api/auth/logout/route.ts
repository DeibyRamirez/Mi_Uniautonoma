import { NextResponse } from "next/server";
import { getRequestOrigin } from "@/lib/http";
import { SESSION_COOKIE } from "@/lib/constants";

export async function POST(request: Request) {
  const origin = getRequestOrigin(request);
  const response = NextResponse.redirect(new URL("/login", origin), 303);
  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https://"),
    path: "/",
    maxAge: 0,
  });
  return response;
}
