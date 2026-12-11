import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { ensureInit } from "@/lib/init-db";
import { SEED_STORE } from "@/lib/seed-data";
import { dbGet, dbAll, dbRun } from "@/lib/db";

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
    const stores = await dbAll("SELECT * FROM stores WHERE is_active = 1 ORDER BY name");
    if (stores.length > 0) {
      return NextResponse.json(stores);
    }
  } catch {
    // DB unavailable
  }

  return NextResponse.json([SEED_STORE]);
}

export async function POST(req: Request) {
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
    const { name, address, phone, tagline, logo_url, ppn_rate } = await req.json();
    const id = "store_" + Date.now();
    await dbRun(
      "INSERT INTO stores (id, name, address, phone, tagline, logo_url, ppn_rate) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [id, name, address, phone, tagline, logo_url || null, ppn_rate || 0.11]
    );
    const store = await dbGet("SELECT * FROM stores WHERE id = ?", [id]);
    return NextResponse.json(store);
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}