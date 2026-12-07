import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { getDb, ensureInit } from "@/lib/init-db";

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
    const { category_id, name, price_r, price_l, image_url } = await req.json();
    await ensureInit();
    const db = getDb();
    db.prepare(
      "UPDATE menu_items SET category_id = ?, name = ?, price_r = ?, price_l = ?, image_url = ? WHERE id = ?"
    ).run(category_id, name, price_r, price_l, image_url || null, id);
    const item = db.prepare("SELECT * FROM menu_items WHERE id = ?").get(id);
    db.close();
    return NextResponse.json(item);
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
  if (!verifyToken(token)) {
    return NextResponse.json({ error: "Session expired" }, { status: 401 });
  }

  try {
    const { id } = await params;
    await ensureInit();
    const db = getDb();
    db.prepare("UPDATE menu_items SET is_active = 0 WHERE id = ?").run(id);
    db.close();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}
