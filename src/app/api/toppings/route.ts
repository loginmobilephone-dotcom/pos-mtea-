import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { ensureInit } from "@/lib/init-db";
import { getSeedToppings } from "@/lib/seed-data";
import { PosSession } from "@/lib/session";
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

  try {
    await ensureInit();
    const toppings = await dbAll("SELECT * FROM toppings WHERE is_active = 1 ORDER BY name");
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
  const payload = await verifyToken(token);
  if (!payload) {
    return NextResponse.json({ error: "Session expired" }, { status: 401 });
  }

  const session = payload as PosSession;

  try {
    const { name, price, store_id } = await req.json();
    await ensureInit();
    const id = "top_" + Date.now();
    await dbRun(
      "INSERT INTO toppings (id, store_id, name, price) VALUES (?, ?, ?, ?)",
      [id, store_id || session.storeId, name, price]
    );
    const top = await dbGet("SELECT * FROM toppings WHERE id = ?", [id]);
    return NextResponse.json(top);
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}