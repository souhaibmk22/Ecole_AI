import { NextResponse, type NextRequest } from "next/server";
import { ROLE_HOME, isAdminOrDirectionRole, isDirectionRole, type Role } from "@/lib/types";

export async function middleware(request: NextRequest) {
  const response = NextResponse.next({ request });
  const pathname = request.nextUrl.pathname;
  const isLoginPage = pathname === "/login";
  const isPlatformRoute =
    pathname.startsWith("/super-admin") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/prof") ||
    pathname.startsWith("/etudiant") ||
    pathname.startsWith("/parent");

  const sessionCookie = request.cookies.get("demo_user")?.value;

  if (sessionCookie) {
    try {
      const sessionUser = JSON.parse(decodeURIComponent(sessionCookie));
      const role = (sessionUser.role || "ETUDIANT").toUpperCase() as Role;
      const homeUrl = ROLE_HOME[role] || "/etudiant";

      if (isLoginPage) {
        const url = request.nextUrl.clone();
        url.pathname = homeUrl;
        return NextResponse.redirect(url);
      }

      if (pathname.startsWith("/super-admin") && !isDirectionRole(role)) {
        const url = request.nextUrl.clone();
        url.pathname = homeUrl;
        return NextResponse.redirect(url);
      }

      if (pathname.startsWith("/admin") && !isAdminOrDirectionRole(role)) {
        const url = request.nextUrl.clone();
        url.pathname = homeUrl;
        return NextResponse.redirect(url);
      }

      if (pathname.startsWith("/prof") && role !== "PROF" && !isDirectionRole(role)) {
        const url = request.nextUrl.clone();
        url.pathname = homeUrl;
        return NextResponse.redirect(url);
      }

      if (pathname.startsWith("/etudiant") && role !== "ETUDIANT" && !isDirectionRole(role)) {
        const url = request.nextUrl.clone();
        url.pathname = homeUrl;
        return NextResponse.redirect(url);
      }

      if (pathname.startsWith("/parent") && role !== "PARENT" && !isDirectionRole(role)) {
        const url = request.nextUrl.clone();
        url.pathname = homeUrl;
        return NextResponse.redirect(url);
      }

      return response;
    } catch {
      // Cookie invalide : considérer comme non connecté
    }
  }

  if (isPlatformRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/super-admin/:path*",
    "/admin/:path*",
    "/prof/:path*",
    "/etudiant/:path*",
    "/parent/:path*",
    "/login",
  ],
};
