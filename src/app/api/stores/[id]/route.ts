import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { ensureInit } from "@/lib/init-db";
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
  if (!verifyToken(token)) {
    return NextResponse.json({ error: "Session expired" }, { status: 401 });
  }

  try {
    const { id } = await params;
    await ensureInit();
    const { name, address, phone, tagline, logo_url, ppn_rate } = await req.json();
    await dbRun(
      "UPDATE stores SET name = ?, address = ?, phone = ?, tagline = ?, logo_url = ?, ppn_rate = ? WHERE id = ?",
      [name, address, phone, tagline, logo_url || null, ppn_rate || 0.11, id]
    );
    const store = await dbGet("SELECT * FROM stores WHERE id = ?", [id]);
    return NextResponse.json(store);
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const cookieStore = await cookies();
  const token = cookieStore.get("pos_session")?.value;
  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  if (!verifyToken(token)) {
    return NextResponse.json({ error: "Session expired" }, { status: 401 });
  }

  try {
    const { id } = await params;
    await ensureInit();
    await dbRun("UPDATE stores SET is_active = 0 WHERE id = ?", [id]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}