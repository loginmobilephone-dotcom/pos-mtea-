import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { ensureInit } from "@/lib/init-db";
import { PosSession } from "@/lib/session";
import { SEED_USERS } from "@/lib/seed-data";
import { hashPassword } from "@/lib/password";
import { dbGet, dbAll, dbRun } from "@/lib/db";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("pos_session")?.value;
  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const payload = await verifyToken(token);
  if (!payload) {
    return NextResponse.json({ error: "Session expired" }, { status: 401 });
  }

  const session = payload as PosSession;
  if (session.role !== "admin") {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }

  try {
    await ensureInit();
    const users = await dbAll(
      "SELECT u.id, u.store_id, u.username, u.role, u.is_active, u.created_at, s.name as store_name FROM users u JOIN stores s ON u.store_id = s.id ORDER BY u.username"
    );
    if (users.length > 0) {
      return NextResponse.json(users);
    }
  } catch {
    // DB unavailable
  }

  return NextResponse.json(
    SEED_USERS.map((u) => ({
      id: u.id,
      store_id: u.store_id,
      username: u.username,
      role: u.role,
      is_active: u.is_active,
      created_at: u.created_at,
      store_name: "M - Tea For Every Mood",
    }))
  );
}

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get("pos_session")?.value;
  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const payload = await verifyToken(token);
  if (!payload) {
    return NextResponse.json({ error: "Session expired" }, { status: 401 });
  }

  const session = payload as PosSession;
  if (session.role !== "admin") {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }

  try {
    const { username, password, role, store_id } = await req.json();
    await ensureInit();
    const id = "user_" + Date.now();
    await dbRun(
      "INSERT INTO users (id, store_id, username, password_hash, role) VALUES (?, ?, ?, ?, ?)",
      [id, store_id || session.storeId, username, await hashPassword(password), role || "kasir"]
    );
    const user = await dbGet("SELECT * FROM users WHERE id = ?", [id]);
    return NextResponse.json(user);
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}