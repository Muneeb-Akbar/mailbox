import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  verifySessionToken,
} from "@/modules/auth/session";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const loginUrl = () => {
    const url = new URL("/login", request.url);
    if (pathname !== "/") url.searchParams.set("from", pathname);
    return NextResponse.redirect(url);
  };

  if (pathname === "/") {
    if (!session) return loginUrl();
    return NextResponse.redirect(
      new URL(session.role === "ADMIN" ? "/admin" : "/customer", request.url)
    );
  }

  if (pathname.startsWith("/login")) {
    if (session) {
      return NextResponse.redirect(
        new URL(session.role === "ADMIN" ? "/admin" : "/customer", request.url)
      );
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin") || pathname.startsWith("/customer")) {
    if (!session) return loginUrl();
    if (pathname.startsWith("/admin") && session.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/customer", request.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/admin/:path*", "/customer/:path*"],
};