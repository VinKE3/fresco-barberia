import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken } from "@/lib/security/crypto";

const PUBLIC_ROUTES = ["/", "/login", "/register", "/forgot-password", "/api/public"];
const AUTH_ROUTES = ["/login", "/register", "/forgot-password"];
const ADMIN_ROUTES = ["/admin", "/api/admin"];

function matchesRoute(pathname: string, routes: string[]): boolean {
  return routes.some((route) =>
    route === "/" ? pathname === "/" : pathname === route || pathname.startsWith(`${route}/`)
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    /\.(png|jpg|jpeg|svg|webp|ico)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get("session_token")?.value;
  const isPublicRoute = matchesRoute(pathname, PUBLIC_ROUTES);
  const isAuthRoute = matchesRoute(pathname, AUTH_ROUTES);
  const isAdminRoute = matchesRoute(pathname, ADMIN_ROUTES);

  const session = sessionCookie
    ? await verifySessionToken(sessionCookie)
    : { valid: false, data: undefined };

  // 1. Bloquear acceso sin sesión válida a rutas privadas
  if (!session.valid && !isPublicRoute) {
    if (pathname.startsWith("/api/")) {
      const response = NextResponse.json({ error: "No autenticado" }, { status: 401 });
      if (sessionCookie) response.cookies.delete("session_token");
      return response;
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    const response = NextResponse.redirect(loginUrl);
    if (sessionCookie) response.cookies.delete("session_token");
    return response;
  }

  // 2. Redirigir usuarios autenticados fuera de páginas de autenticación
  if (session.valid && isAuthRoute) {
    const target =
      session.data?.role === "client" ? "/mi-cuenta" : "/dashboard";
    return NextResponse.redirect(new URL(target, request.url));
  }

  // 3. Verificar rol extraído del payload firmado criptográficamente
  if (
    isAdminRoute &&
    session.data?.role !== "owner" &&
    session.data?.role !== "manager"
  ) {
    return NextResponse.json(
      { error: "Acceso denegado: permisos insuficientes" },
      { status: 403 }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
