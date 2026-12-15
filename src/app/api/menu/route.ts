import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { PosSession } from "@/lib/session";
import { ensureInit } from "@/lib/init-db";
import { getSeedMenuItems, getSeedCategories } from "@/lib/seed-data";
import { dbGet, dbAll, dbRun } from "@/lib/db";
import { normalizePromo } from "@/lib/promo";
import { normalizeLowStockThreshold, normalizeStock } from "@/lib/stock";

export async function GET(req: Request) {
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
  const { searchParams } = new URL(req.url);
  const categoryId = searchParams.get("categoryId");
  const storeId = searchParams.get("storeId");
  // Menu management needs out-of-stock and inactive items too.
  const includeInactive =
    searchParams.get("includeInactive") === "1" && session.role === "admin";

  let filterStoreId: string | null = null;
  if (storeId) {
    filterStoreId = storeId;
  } else if (session.role !== "admin") {
    filterStoreId = session.storeId;
  }

  try {
    await ensureInit();
    let query = `
      SELECT mi.*, c.name as category_name
      FROM menu_items mi
      JOIN categories c ON mi.category_id = c.id
      WHERE 1=1
    `;
    const params: (string | number)[] = [];

    if (!includeInactive) {
      query += " AND mi.is_active = 1";
    }

    if (filterStoreId) {
      query += " AND mi.store_id = ?";
      params.push(filterStoreId);
    }

    if (categoryId) {
      query += " AND mi.category_id = ?";
      params.push(categoryId);
    }

    query += " ORDER BY c.name, mi.name";

    const items = await dbAll(query, params);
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
  const seedCats = getSeedCategories();
  const catIdByName = new Map<string, string>(
    seedCats.map((c: { id: string; name: string }) => [c.name, c.id])
  );
  const created_at = new Date().toISOString();
  return NextResponse.json(
    items.map((i) => ({
      id: i.id,
      store_id: "store_default",
      category_id: catIdByName.get(i.category) || "",
      category: i.category,
      category_name: i.category,
      name: i.name,
      price_r: i.priceR,
      price_l: i.priceL,
      image_url: i.image || null,
      stock: null,
      low_stock_threshold: 5,
      is_active: 1,
      created_at,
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

  try {
    const {
      category_id,
      name,
      price_r,
      price_l,
      store_id,
      image_url,
      promo_type,
      stock,
      low_stock_threshold,
    } = await req.json();
    await ensureInit();
    const id = "item_" + Date.now();
    const stockValue = normalizeStock(stock);
    await dbRun(
      "INSERT INTO menu_items (id, store_id, category_id, name, price_r, price_l, image_url, promo_type, stock, low_stock_threshold, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        id,
        store_id || session.storeId,
        category_id,
        name,
        price_r,
        price_l,
        image_url || null,
        normalizePromo(promo_type),
        stockValue,
        normalizeLowStockThreshold(low_stock_threshold),
        stockValue === 0 ? 0 : 1,
      ]
    );
    const item = await dbGet("SELECT * FROM menu_items WHERE id = ?", [id]);
    return NextResponse.json(item);
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}