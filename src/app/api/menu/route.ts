import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { PosSession } from "@/lib/session";
import { getDb, ensureInit } from "@/lib/init-db";
import { getSeedMenuItems, getSeedCategories } from "@/lib/seed-data";

export async function GET(req: Request) {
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
  const { searchParams } = new URL(req.url);
  const categoryId = searchParams.get("categoryId");
  const storeId = searchParams.get("storeId");

  // Determine which store to filter by
  let filterStoreId: string | null = null;
  if (storeId) {
    filterStoreId = storeId;
  } else if (session.role !== "admin") {
    filterStoreId = session.storeId;
  }

  try {
    await ensureInit();
    const db = getDb();
    let query = `
      SELECT mi.*, c.name as category_name
      FROM menu_items mi
      JOIN categories c ON mi.category_id = c.id
      WHERE mi.is_active = 1
    `;
    const params: (string | number)[] = [];

    if (filterStoreId) {
      query += " AND mi.store_id = ?";
      params.push(filterStoreId);
    }

    if (categoryId) {
      query += " AND mi.category_id = ?";
      params.push(categoryId);
    }

    query += " ORDER BY c.name, mi.name";

    const items = db.prepare(query).all(...params);
    db.close();
    if (items.length > 0) {
      return NextResponse.json(items);
    }
  } catch {
    // DB unavailable
  }

  let items = getSeedMenuItems();
  if (filterStoreId) {
    items = items.filter((i) => i.id.startsWith("item_"));
  }
  if (categoryId) {
    const cat = getSeedCategories().find((c: { id: string; name: string }) => c.id === categoryId);
    if (cat) {
      items = items.filter((i) => i.category === cat.name);
    }
  }
  return NextResponse.json(items);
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
    const { category_id, name, price_r, price_l, store_id, image_url } = await req.json();
    await ensureInit();
    const db = getDb();
    const id = "item_" + Date.now();
    db.prepare(
      "INSERT INTO menu_items (id, store_id, category_id, name, price_r, price_l, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).run(id, store_id || session.storeId, category_id, name, price_r, price_l, image_url || null);
    const item = db.prepare("SELECT * FROM menu_items WHERE id = ?").get(id);
    db.close();
    return NextResponse.json(item);
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}
