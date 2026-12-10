import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { setD1Binding, setR2Bucket } from "@/lib/init-db";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("pos_session")?.value;

  // Initialize Cloudflare bindings if available
  // These are injected by Cloudflare Pages when using D1/R2 bindings
  const env = (req as unknown as { env?: { DB?: unknown; R2?: unknown; R2_BUCKET?: unknown } }).env;
  if (env?.DB) {
    setD1Binding(env.DB);
  }
  if (env?.R2_BUCKET) {
    setR2Bucket(env.R2_BUCKET);
  } else if (env?.R2) {
    setR2Bucket(env.R2);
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