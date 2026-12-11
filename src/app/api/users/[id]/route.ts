import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { ensureInit } from "@/lib/init-db";
import { PosSession } from "@/lib/session";
import { hashPassword } from "@/lib/password";
import { dbGet, dbRun } from "@/lib/db";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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
    const { id } = await params;
    const { username, password, role, is_active, store_id } = await req.json();
    if (role !== undefined && role !== "admin" && role !== "kasir") {
      return NextResponse.json({ error: "Role tidak valid" }, { status: 400 });
    }
    await ensureInit();
    const fields: string[] = [];
    const values: unknown[] = [];
    if (username !== undefined) {
      fields.push("username = ?");
      values.push(username);
    }
    if (password !== undefined) {
      fields.push("password_hash = ?");
      values.push(await hashPassword(password));
    }
    if (role !== undefined) {
      fields.push("role = ?");
      values.push(role);
    }
    if (is_active !== undefined) {
      fields.push("is_active = ?");
      values.push(is_active ? 1 : 0);
    }
    if (store_id !== undefined) {
      fields.push("store_id = ?");
      values.push(store_id);
    }
    if (fields.length > 0) {
      values.push(id);
      await dbRun(`UPDATE users SET ${fields.join(", ")} WHERE id = ?`, values);
    }
    const user = await dbGet("SELECT * FROM users WHERE id = ?", [id]);
    return NextResponse.json(user);
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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
    const { id } = await params;
    await ensureInit();
    await dbRun("DELETE FROM users WHERE id = ?", [id]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}