import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { ensureInit } from "@/lib/init-db";
import { PosSession } from "@/lib/session";
import { dbGet, dbAll, dbRun } from "@/lib/db";
import { normalizePromo, calculateMenuPromoDiscount } from "@/lib/promo";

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

  const session = payload as PosSession;

  try {
    await ensureInit();
    let where = "WHERE 1=1";
    const params: (string | number)[] = [];

    if (session.role !== "admin") {
      where += " AND t.store_id = ?";
      params.push(session.storeId);
    }

    const [transactions, items, toppings] = await Promise.all([
      dbAll<Record<string, unknown> & { id: string }>(
        `SELECT t.*, u.username as cashier_name
         FROM transactions t
         JOIN users u ON t.user_id = u.id
         ${where}
         ORDER BY t.created_at DESC`,
        params
      ),
      dbAll<Record<string, unknown> & { id: string; transaction_id: string }>(
        `SELECT ti.*
         FROM transaction_items ti
         JOIN transactions t ON ti.transaction_id = t.id
         ${where}`,
        params
      ),
      dbAll<Record<string, unknown> & { transaction_item_id: string }>(
        `SELECT tt.*
         FROM transaction_toppings tt
         JOIN transaction_items ti ON tt.transaction_item_id = ti.id
         JOIN transactions t ON ti.transaction_id = t.id
         ${where}`,
        params
      ),
    ]);

    const toppingsByItem = new Map<string, Record<string, unknown>[]>();
    for (const top of toppings) {
      const list = toppingsByItem.get(top.transaction_item_id);
      if (list) list.push(top);
      else toppingsByItem.set(top.transaction_item_id, [top]);
    }

    const itemsByTx = new Map<string, Record<string, unknown>[]>();
    for (const item of items) {
      const withToppings = {
        ...item,
        toppings: toppingsByItem.get(item.id) || [],
      };
      const list = itemsByTx.get(item.transaction_id);
      if (list) list.push(withToppings);
      else itemsByTx.set(item.transaction_id, [withToppings]);
    }

    const withItems = transactions.map((tx) => ({
      ...tx,
      items: itemsByTx.get(tx.id) || [],
    }));

    return NextResponse.json(withItems);
  } catch {
    return NextResponse.json([]);
  }
}

export async function DELETE() {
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
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await ensureInit();
    const scope = session.storeId;
    await dbRun(
      "DELETE FROM transaction_toppings WHERE transaction_item_id IN (SELECT ti.id FROM transaction_items ti JOIN transactions t ON ti.transaction_id = t.id WHERE t.store_id = ?)",
      [scope]
    );
    await dbRun(
      "DELETE FROM transaction_items WHERE transaction_id IN (SELECT id FROM transactions WHERE store_id = ?)",
      [scope]
    );
    const result = await dbRun("DELETE FROM transactions WHERE store_id = ?", [scope]);
    return NextResponse.json({ success: true, deleted: result.changes });
  } catch (error) {
    console.error("Failed to clear transactions", error);
    return NextResponse.json({ error: "Gagal menghapus data penjualan" }, { status: 500 });
  }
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
  const body = await req.json();
  const rawItems = Array.isArray(body?.items) ? body.items : [];

  // Normalize once; server is the source of truth for totals.
  const items = rawItems.map((raw: Record<string, unknown>) => {
    const basePrice = Number(raw?.basePrice) || 0;
    const toppingPrice = Number(raw?.toppingPrice) || 0;
    const quantity = Math.max(1, Math.trunc(Number(raw?.quantity) || 1));
    return {
      menuItemId: String(raw?.menuItemId || ""),
      name: String(raw?.name || ""),
      size: raw?.size === "L" ? "L" : "R",
      basePrice,
      toppingPrice,
      quantity,
      sugar: raw?.sugar || null,
      ice: raw?.ice || null,
      notes: raw?.notes || null,
      toppings: Array.isArray(raw?.toppings) ? raw.toppings : [],
      promoType: normalizePromo(raw?.promoType),
      total: (basePrice + toppingPrice) * quantity,
    };
  });

  const subtotal = items.reduce((sum: number, it: { total: number }) => sum + it.total, 0);
  const discountAmount = calculateMenuPromoDiscount(items);
  const payable = subtotal - discountAmount;
  const ppnAmount = Math.round((payable / 1.11) * 0.11);
  const netAmount = payable - ppnAmount;
  const grandTotal = payable;

  const paymentMethod = String(body?.paymentMethod || "");
  const cashAmount = Number(body?.cashAmount) || 0;
  const cash = paymentMethod === "Tunai" ? cashAmount : payable;
  const changeAmount = Math.max(0, cash - payable);

  const transactionId = "txn_" + Date.now();
  try {
    await ensureInit();

    // Stock check for tracked items only.
    const needed = new Map<string, { qty: number; name: string }>();
    for (const it of items) {
      if (!it.menuItemId) continue;
      const cur = needed.get(it.menuItemId) || { qty: 0, name: it.name };
      cur.qty += it.quantity;
      needed.set(it.menuItemId, cur);
    }

    const tracked: { id: string; qty: number }[] = [];
    if (needed.size > 0) {
      const ids = [...needed.keys()];
      const placeholders = ids.map(() => "?").join(", ");
      const rows = await dbAll<{ id: string; name: string; stock: number | null }>(
        `SELECT id, name, stock FROM menu_items WHERE id IN (${placeholders})`,
        ids
      );
      for (const row of rows) {
        if (row.stock == null) continue;
        const need = needed.get(row.id);
        if (!need) continue;
        if (row.stock < need.qty) {
          return NextResponse.json(
            { error: `Stok ${row.name} tinggal ${row.stock}. Kurangi jumlah atau tambah stok dulu.` },
            { status: 409 }
          );
        }
        tracked.push({ id: row.id, qty: need.qty });
      }
    }

    await dbRun(
      `INSERT INTO transactions (id, store_id, user_id, order_mode, payment_method, subtotal, discount_amount, ppn_amount, net_amount, grand_total, cash_amount, change_amount, customer_name, customer_phone)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        transactionId,
        session.storeId,
        session.userId,
        body?.orderMode,
        paymentMethod,
        subtotal,
        discountAmount,
        ppnAmount,
        netAmount,
        grandTotal,
        cashAmount,
        changeAmount,
        body?.customerName || null,
        body?.customerPhone || null,
      ]
    );

    // Track the most recent paid item with a buy-N-get-1 promo so the free
    // line that follows it in the cart can be linked for later void handling.
    let lastPromoItemId: string | null = null;
    for (const it of items) {
      const itemId = "ti_" + Date.now() + Math.random().toString(36).slice(2);
      const isFreeLine =
        it.basePrice === 0 && /\(Gratis\)\s*$/.test(String(it.name || ""));
      const linkedItemId = isFreeLine ? lastPromoItemId : null;
      await dbRun(
        `INSERT INTO transaction_items (id, transaction_id, menu_item_id, menu_item_name, size, base_price, quantity, topping_price, total, sugar, ice, notes, promo_type, linked_item_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          itemId,
          transactionId,
          it.menuItemId,
          it.name,
          it.size,
          it.basePrice,
          it.quantity,
          it.toppingPrice,
          it.total,
          it.sugar,
          it.ice,
          it.notes,
          it.promoType,
          linkedItemId,
        ]
      );

      const promo = normalizePromo(it.promoType);
      if (promo === "bogo" || promo === "b2g1") {
        lastPromoItemId = itemId;
      } else if (isFreeLine) {
        lastPromoItemId = null;
      }

      for (const toppingId of it.toppings) {
        const top = (await dbGet("SELECT name, price FROM toppings WHERE id = ?", [
          toppingId,
        ])) as { name: string; price: number } | undefined;
        await dbRun(
          `INSERT INTO transaction_toppings (id, transaction_item_id, topping_id, topping_name, price)
           VALUES (?, ?, ?, ?, ?)`,
          [
            "tt_" + Date.now() + Math.random().toString(36).slice(2),
            itemId,
            toppingId,
            top?.name || "",
            top?.price || 0,
          ]
        );
      }
    }

    for (const entry of tracked) {
      await dbRun(
        `UPDATE menu_items
         SET stock = stock - ?,
             is_active = CASE WHEN stock - ? <= 0 THEN 0 ELSE is_active END
         WHERE id = ? AND stock IS NOT NULL`,
        [entry.qty, entry.qty, entry.id]
      );
    }
  } catch (error) {
    console.error("Failed to save transaction", error);
    return NextResponse.json(
      { error: "Transaksi gagal disimpan" },
      { status: 500 }
    );
  }

  return NextResponse.json({ id: transactionId, success: true });
}
