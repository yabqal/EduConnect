import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { getRoleFromToken } from "./lib/auth/jwt";

const TOKEN_COOKIE = "educonnect_token";
const ROLE_PREFIXES = {
  Admin: "/admin",
  Institution: "/institution",
  Instructor: "/instructor",
} as const;

type PortalRole = keyof typeof ROLE_PREFIXES;

const isPortalPath = (pathname: string) =>
  pathname.startsWith("/admin") ||
  pathname.startsWith("/institution") ||
  pathname.startsWith("/instructor");

const getRequiredRole = (pathname: string): PortalRole | null => {
  if (pathname.startsWith("/admin")) return "Admin";
  if (pathname.startsWith("/institution")) return "Institution";
  if (pathname.startsWith("/instructor")) return "Instructor";
  return null;
};

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!isPortalPath(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get(TOKEN_COOKIE)?.value;

  if (!token) {
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const role = getRoleFromToken(token);
  const requiredRole = getRequiredRole(pathname);

  if (!role || !requiredRole) {
    return NextResponse.redirect(new URL("/auth/login", request.url));
  }

  if (role === "Learner") {
    return NextResponse.redirect(new URL("/use-mobile-app", request.url));
  }

  if (role !== requiredRole) {
    const prefix = ROLE_PREFIXES[role as PortalRole];
    if (prefix) {
      return NextResponse.redirect(new URL(`${prefix}/dashboard`, request.url));
    }
    return NextResponse.redirect(new URL("/unauthorized", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/institution/:path*", "/instructor/:path*"],
};
