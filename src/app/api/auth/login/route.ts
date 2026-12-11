import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { signToken } from "@/lib/jwt";
import { ensureInit } from "@/lib/init-db";
import { findSeedUser } from "@/lib/seed-data";
import { verifyPassword } from "@/lib/password";
import { dbGet, dbRun } from "@/lib/db";

const attempts = new Map<string, { count: number; reset: number }>();
function rateLimit(key: string): boolean {
  const now = Date.now();
  const rec = attempts.get(key);
  if (!rec || now > rec.reset) {
    attempts.set(key, { count: 1, reset: now + 60_000 });
    return true;
  }
  if (rec.count >= 5) return false;
  rec.count += 1;
  return true;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(ip)) {
    return NextResponse.json({ error: "Terlalu banyak percobaan" }, { status: 429 });
  }
  const { username, password } = await req.json();
  if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
    return NextResponse.json({ error: "Username dan password wajib" }, { status: 400 });
  }

  // Try database first
  try {
    await ensureInit();
    const user = await dbGet(
      "SELECT u.*, s.name as store_name, s.id as store_id FROM users u JOIN stores s ON u.store_id = s.id WHERE u.username = ? AND u.is_active = 1",
      [username]
    ) as {
      id: string;
      store_id: string;
      store_name: string;
      username: string;
      role: string;
      password_hash: string;
    } | undefined;

    if (user && await verifyPassword(password, user.password_hash)) {
      const token = await signToken({
        userId: user.id,
        storeId: user.store_id,
        storeName: user.store_name,
        username: user.username,
        role: user.role,
      });
      const cookieStore = await cookies();
      cookieStore.set("pos_session", token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
        secure: process.env.NODE_ENV === "production",
      });
      return NextResponse.json({
        user: {
          userId: user.id,
          storeId: user.store_id,
          storeName: user.store_name,
          username: user.username,
          role: user.role as "admin" | "kasir",
        },
      });
    }
  } catch {
    // DB unavailable, fall through to seed data
  }

  // Fall back to embedded seed data
  const seedUser = await findSeedUser(username, password);
  if (!seedUser) {
    return NextResponse.json({ error: "Username atau password salah" }, { status: 401 });
  }

  const token = await signToken(seedUser);
  const cookieStore = await cookies();
  cookieStore.set("pos_session", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return NextResponse.json({ user: seedUser });
}