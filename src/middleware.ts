import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("pos_session")?.value;

  // Initialize Cloudflare D1 binding if available
  // These are injected by Cloudflare Pages when using D1 bindings
  const env = (req as unknown as { env?: { DB?: unknown } }).env;
  if (env?.DB) {
    // Dynamic import to avoid Edge Runtime issues
    const { setD1Binding } = await import("@/lib/init-db");
    setD1Binding(env.DB);
  }

  // Public routes
  if (pathname === "/login" || pathname === "/api/auth/login") {
    return NextResponse.next();
  }

  // Redirect root to /pos if authenticated, else to /login
  if (pathname === "/") {
    if (token) {
      return NextResponse.redirect(new URL("/pos", req.url));
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Protect page routes (not API)
  if (!pathname.startsWith("/api/") && !token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};