import { auth } from "@/auth";
import { NextResponse } from "next/server";

/**
 * Protege todas las rutas del portal (requieren login Google autorizado).
 * Rutas públicas:
 *  - /login y /api/auth/*        (flujo de login)
 *  - /r/*  y /api/r/*             (landings de sesión para alumnos)
 *  - /w/*  y /api/w/*             (Wrappeds para alumnos)
 *  - /api/drive/* (callback OAuth Drive, redirect de Google)
 *  - /videos/*  (archivos mp4 servidos desde public/videos)
 *  - /_next/*, favicon, etc.
 */
export default auth((req) => {
  const { pathname } = req.nextUrl;

  const isPublic =
    pathname === "/login" ||
    pathname.startsWith("/api/auth/") ||
    pathname.startsWith("/r/") ||
    pathname.startsWith("/w/") ||
    pathname.startsWith("/api/r/") ||
    pathname.startsWith("/api/w/") ||
    pathname.startsWith("/api/drive/");

  if (isPublic) return NextResponse.next();

  if (!req.auth) {
    const loginUrl = new URL("/login", req.url);
    if (pathname !== "/") loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    // Ignora assets estáticos, favicon, archivos con extensión (imágenes, mp4, css, js, etc.)
    "/((?!_next/static|_next/image|_next/data|favicon.ico|.*\\..*).*)",
  ],
};
