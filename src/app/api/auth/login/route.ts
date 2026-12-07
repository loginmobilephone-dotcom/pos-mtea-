import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { signToken } from "@/lib/jwt";
import { getDb, ensureInit } from "@/lib/init-db";
import { findSeedUser } from "@/lib/seed-data";

export async function POST(req: Request) {
  const { username, password } = await req.json();

  // Try database first
  try {
    await ensureInit();
    const db = getDb();
    const user = db
      .prepare(
        "SELECT u.*, s.name as store_name, s.id as store_id FROM users u JOIN stores s ON u.store_id = s.id WHERE u.username = ? AND u.is_active = 1"
      )
      .get(username) as {
        id: string;
        store_id: string;
        store_name: string;
        username: string;
        role: string;
        password_hash: string;
      } | undefined;

    if (user && user.password_hash === password) {
      const token = signToken({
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
      });
      db.close();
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
    db.close();
  } catch {
    // DB unavailable, fall through to seed data
  }

  // Fall back to embedded seed data
  const seedUser = findSeedUser(username, password);
  if (!seedUser) {
    return NextResponse.json({ error: "Username atau password salah" }, { status: 401 });
  }

  const token = signToken(seedUser);
  const cookieStore = await cookies();
  cookieStore.set("pos_session", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return NextResponse.json({ user: seedUser });
}
