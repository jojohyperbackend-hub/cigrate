import { NextRequest, NextResponse } from "next/server";

const PUBLIC_PATHS = ["/login"];
const PROTECTED_PATHS = ["/", "/stats"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Ambil session token dari cookie (disimpan setelah login)
  const token = req.cookies.get("cigrate_session")?.value;

  const isPublicPath = PUBLIC_PATHS.some((p) => pathname === p);
  const isProtectedPath = PROTECTED_PATHS.some((p) =>
    pathname === p || pathname.startsWith(p + "/")
  );

  // Sudah login → jangan bisa akses /login lagi
  if (token && isPublicPath) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // Belum login → tidak bisa akses protected path
  if (!token && isProtectedPath) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon|api).*)",
  ],
};