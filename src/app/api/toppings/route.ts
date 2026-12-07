import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { getDb, ensureInit } from "@/lib/init-db";
import { getSeedToppings } from "@/lib/seed-data";
import { PosSession } from "@/lib/session";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("pos_session")?.value;
  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  if (!verifyToken(token)) {
    return NextResponse.json({ error: "Session expired" }, { status: 401 });
  }

  try {
    await ensureInit();
    const db = getDb();
    const toppings = db
      .prepare("SELECT * FROM toppings WHERE is_active = 1 ORDER BY name")
      .all();
    db.close();
    if (toppings.length > 0) {
      return NextResponse.json(toppings);
    }
  } catch {
    // DB unavailable
  }

  return NextResponse.json(getSeedToppings());
}

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get("pos_session")?.value;
  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const payload = verifyToken(token);
  if (!payload) {
    return NextResponse.json({ error: "Session expired" }, { status: 401 });
  }

  const session = payload as PosSession;

  try {
    const { name, price, store_id } = await req.json();
    await ensureInit();
    const db = getDb();
    const id = "top_" + Date.now();
    db.prepare(
      "INSERT INTO toppings (id, store_id, name, price) VALUES (?, ?, ?, ?)"
    ).run(id, store_id || session.storeId, name, price);
    const top = db.prepare("SELECT * FROM toppings WHERE id = ?").get(id);
    db.close();
    return NextResponse.json(top);
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}
