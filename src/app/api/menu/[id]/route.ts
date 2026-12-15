import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { ensureInit } from "@/lib/init-db";
import { dbGet, dbRun } from "@/lib/db";
import { normalizePromo } from "@/lib/promo";
import { normalizeLowStockThreshold, normalizeStock } from "@/lib/stock";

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
    const {
      category_id,
      name,
      price_r,
      price_l,
      image_url,
      promo_type,
      stock,
      low_stock_threshold,
    } = await req.json();
    await ensureInit();

    const current = await dbGet<{ stock: number | null; is_active: number }>(
      "SELECT stock, is_active FROM menu_items WHERE id = ?",
      [id]
    );
    if (!current) {
      return NextResponse.json({ error: "Menu tidak ditemukan" }, { status: 404 });
    }

    const stockValue =
      stock === undefined ? current.stock : normalizeStock(stock);

    // Stock 0 turns the menu off. Restocking from 0 turns it back on.
    let isActive = current.is_active;
    if (stockValue !== null && stockValue <= 0) {
      isActive = 0;
    } else if (
      current.stock !== null &&
      current.stock <= 0 &&
      stockValue !== null &&
      stockValue > 0
    ) {
      isActive = 1;
    }

    await dbRun(
      "UPDATE menu_items SET category_id = ?, name = ?, price_r = ?, price_l = ?, image_url = ?, promo_type = ?, stock = ?, low_stock_threshold = ?, is_active = ? WHERE id = ?",
      [
        category_id,
        name,
        price_r,
        price_l,
        image_url || null,
        normalizePromo(promo_type),
        stockValue,
        normalizeLowStockThreshold(low_stock_threshold),
        isActive,
        id,
      ]
    );
    const item = await dbGet("SELECT * FROM menu_items WHERE id = ?", [id]);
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
    await dbRun("UPDATE menu_items SET is_active = 0 WHERE id = ?", [id]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}