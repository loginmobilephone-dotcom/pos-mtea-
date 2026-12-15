import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { ensureInit } from "@/lib/init-db";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { PosSession } from "@/lib/session";

export async function GET(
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

  try {
    const { id } = await params;
    await ensureInit();

    const tx = await dbGet<{
      id: string;
      store_id: string;
      subtotal: number;
      discount_amount?: number;
      ppn_amount: number;
      net_amount: number;
      grand_total: number;
      order_mode: string;
      payment_method: string;
      cash_amount: number;
      change_amount: number;
      created_at: string;
      is_voided: number;
      cashier_name: string;
      customer_name?: string | null;
      customer_phone?: string | null;
    }>(
      "SELECT t.*, u.username as cashier_name FROM transactions t JOIN users u ON t.user_id = u.id WHERE t.id = ?",
      [id]
    );
    if (!tx) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }
    if (session.role !== "admin" && tx.store_id !== session.storeId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Older databases may not have the void/promo columns yet.
    try {
      const cols = await dbAll<{ name: string }>(
        "PRAGMA table_info(transaction_items)"
      );
      const names = new Set(cols.map((c) => c.name));
      if (!names.has("is_voided")) {
        await dbRun("ALTER TABLE transaction_items ADD COLUMN is_voided INTEGER DEFAULT 0");
      }
      if (!names.has("void_reason")) {
        await dbRun("ALTER TABLE transaction_items ADD COLUMN void_reason TEXT");
      }
      if (!names.has("promo_type")) {
        await dbRun("ALTER TABLE transaction_items ADD COLUMN promo_type TEXT DEFAULT 'none'");
      }
      if (!names.has("linked_item_id")) {
        await dbRun("ALTER TABLE transaction_items ADD COLUMN linked_item_id TEXT");
      }
    } catch {
      // Ignore migration errors
    }

    const items = await dbAll<{
      id: string;
      menu_item_id: string;
      menu_item_name: string;
      size: string;
      base_price: number;
      quantity: number;
      topping_price: number;
      total: number;
      sugar: string | null;
      ice: string | null;
      notes: string | null;
      is_voided?: number;
      void_reason?: string | null;
      promo_type?: string | null;
    }>("SELECT * FROM transaction_items WHERE transaction_id = ?", [id]);

    const itemsWithToppings = await Promise.all(
      items.map(async (item) => {
        const toppings = await dbAll<{
          topping_id: string;
          topping_name: string;
          price: number;
        }>(
          "SELECT topping_id, topping_name, price FROM transaction_toppings WHERE transaction_item_id = ?",
          [item.id]
        );
        return {
          id: item.id,
          menuItemId: item.menu_item_id,
          name: item.menu_item_name,
          category: "",
          size: item.size as "R" | "L",
          basePrice: item.base_price,
          toppings: toppings.map((t) => t.topping_id),
          toppingPrice: item.topping_price,
          quantity: item.quantity,
          sugar: item.sugar || undefined,
          ice: item.ice || undefined,
          notes: item.notes || undefined,
          total: item.total,
          toppingNames: toppings.map((t) => t.topping_name),
          isVoided: !!item.is_voided,
          voidReason: item.void_reason || undefined,
          promoType: item.promo_type || "none",
        };
      })
    );

    const voids = await dbAll(
      `SELECT v.*, u.username as user_name
         FROM transaction_voids v
         LEFT JOIN users u ON v.user_id = u.id
         WHERE v.transaction_id = ?
         ORDER BY v.created_at DESC`,
      [id]
    );

    return NextResponse.json({
      id: tx.id,
      items: itemsWithToppings,
      subtotal: tx.subtotal,
      discountAmount: tx.discount_amount || 0,
      ppnAmount: tx.ppn_amount,
      netAmount: tx.net_amount,
      grandTotal: tx.grand_total,
      orderMode: tx.order_mode,
      paymentMethod: tx.payment_method,
      cashAmount: tx.cash_amount,
      change: tx.change_amount,
      createdAt: tx.created_at,
      is_voided: tx.is_voided,
      cashierName: tx.cashier_name,
      customerName: tx.customer_name || undefined,
      customerPhone: tx.customer_phone || undefined,
      voids,
    });
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}

export async function PATCH(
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

  try {
    const { id } = await params;
    const { is_voided } = await req.json();
    await ensureInit();

    const tx = await dbGet<{ store_id: string; is_voided: number }>(
      "SELECT * FROM transactions WHERE id = ?",
      [id]
    );
    if (!tx) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }
    if (session.role !== "admin" && tx.store_id !== session.storeId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const nextVoided = is_voided ? 1 : 0;

    // A voided sale puts the cups back. Un-voiding takes them out again.
    if (tx.is_voided !== nextVoided) {
      const rows = await dbAll<{ menu_item_id: string; quantity: number }>(
        `SELECT menu_item_id, quantity FROM transaction_items
         WHERE transaction_id = ? AND COALESCE(is_voided, 0) = 0 AND menu_item_id IS NOT NULL`,
        [id]
      );
      const qtyByItem = new Map<string, number>();
      for (const row of rows) {
        qtyByItem.set(
          row.menu_item_id,
          (qtyByItem.get(row.menu_item_id) || 0) + (row.quantity || 1)
        );
      }
      for (const [menuItemId, qty] of qtyByItem) {
        if (nextVoided === 1) {
          // Void only adds stock. Active status stays as the admin set it.
          await dbRun(
            "UPDATE menu_items SET stock = stock + ? WHERE id = ? AND stock IS NOT NULL",
            [qty, menuItemId]
          );
        } else {
          await dbRun(
            "UPDATE menu_items SET stock = CASE WHEN stock < ? THEN 0 ELSE stock - ? END, is_active = CASE WHEN stock - ? <= 0 THEN 0 ELSE is_active END WHERE id = ? AND stock IS NOT NULL",
            [qty, qty, qty, menuItemId]
          );
        }
      }
    }

    await dbRun("UPDATE transactions SET is_voided = ? WHERE id = ?", [
      nextVoided,
      id,
    ]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}
