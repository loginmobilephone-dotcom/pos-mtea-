import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { ensureInit } from "@/lib/init-db";
import { PosSession } from "@/lib/session";
import { dbGet, dbAll, dbTransaction } from "@/lib/db";
import { calculateMenuPromoDiscount, normalizePromo } from "@/lib/promo";

const PPN_RATE = 0.11;

type TxRow = {
  id: string;
  store_id: string;
  payment_method: string;
  cash_amount: number;
  grand_total: number;
  is_voided: number;
};

type ItemRow = {
  id: string;
  menu_item_id: string;
  menu_item_name: string;
  quantity: number;
  total: number;
  is_voided: number;
  promo_type: string | null;
  base_price: number;
};

type ReplacementInput = {
  menuItemId?: string;
  name?: string;
  size?: string;
  basePrice?: number;
  quantity?: number;
  note?: string;
  promoType?: string;
};

type ActiveItemRow = {
  base_price: number;
  topping_price: number;
  quantity: number;
  total: number;
  menu_item_id: string;
  promo_type: string;
};

export async function POST(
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

  const { id } = await params;
  let body: {
    itemId?: string;
    reason?: string;
    replacement?: ReplacementInput | null;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }

  const itemId = String(body.itemId || "");
  const reason = String(body.reason || "").trim();
  if (!itemId) {
    return NextResponse.json({ error: "Item wajib dipilih" }, { status: 400 });
  }
  if (!reason) {
    return NextResponse.json({ error: "Alasan void wajib diisi" }, { status: 400 });
  }

  const replacement = body.replacement || null;
  const replacementQty = replacement
    ? Math.max(1, Math.trunc(Number(replacement.quantity) || 1))
    : 0;
  const replacementPrice = replacement
    ? Math.max(0, Math.trunc(Number(replacement.basePrice) || 0))
    : 0;
  const replacementTotal = replacementPrice * replacementQty;

  try {
    await ensureInit();

    const txRow = await dbGet<TxRow>(
      "SELECT id, store_id, payment_method, cash_amount, grand_total, is_voided FROM transactions WHERE id = ?",
      [id]
    );
    if (!txRow) {
      return NextResponse.json({ error: "Transaksi tidak ditemukan" }, { status: 404 });
    }
    if (session.role !== "admin" && txRow.store_id !== session.storeId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (txRow.is_voided) {
      return NextResponse.json(
        { error: "Transaksi ini sudah dibatalkan" },
        { status: 400 }
      );
    }

    const item = await dbGet<ItemRow>(
      "SELECT id, menu_item_id, menu_item_name, quantity, total, is_voided, promo_type, base_price FROM transaction_items WHERE id = ? AND transaction_id = ?",
      [itemId, id]
    );
    if (!item) {
      return NextResponse.json({ error: "Item tidak ditemukan" }, { status: 404 });
    }
    if (item.is_voided) {
      return NextResponse.json({ error: "Item ini sudah di-void" }, { status: 400 });
    }

    const now = new Date().toISOString();
    const oldGrand = txRow.grand_total;
    const newItemId = replacement
      ? "ti_" + Date.now() + Math.random().toString(36).slice(2)
      : null;

    await dbTransaction(async (tx) => {
      await tx.run(
        "UPDATE transaction_items SET is_voided = 1, void_reason = ?, voided_at = ? WHERE id = ?",
        [reason, now, itemId]
      );

      // The voided cup goes back to stock. Active status stays as the admin set it.
      if (item.menu_item_id) {
        const restoreQty = Math.max(1, item.quantity || 1);
        await tx.run(
          "UPDATE menu_items SET stock = stock + ? WHERE id = ? AND stock IS NOT NULL",
          [restoreQty, item.menu_item_id]
        );
      }

      // If a paid item with a buy-N-get-1 promo is voided, also void and
      // restore stock for the free item line that came with it.
      const promo = String(item.promo_type || "none");
      if (promo === "bogo" || promo === "b2g1") {
        let freeRows = await tx.all<{ id: string; menu_item_id: string; quantity: number }>(
          `SELECT id, menu_item_id, quantity FROM transaction_items
           WHERE transaction_id = ? AND linked_item_id = ? AND COALESCE(is_voided, 0) = 0`,
          [id, itemId]
        );
        if (freeRows.length === 0) {
          // Fallback for older data without links: a single unlinked free line.
          const candidates = await tx.all<{ id: string; menu_item_id: string; quantity: number }>(
            `SELECT id, menu_item_id, quantity FROM transaction_items
             WHERE transaction_id = ? AND COALESCE(is_voided, 0) = 0
               AND base_price = 0 AND linked_item_id IS NULL
               AND menu_item_name LIKE '%(Gratis)'`,
            [id]
          );
          if (candidates.length === 1) freeRows = candidates;
        }
        for (const free of freeRows) {
          await tx.run(
            "UPDATE transaction_items SET is_voided = 1, void_reason = ?, voided_at = ? WHERE id = ?",
            ["Otomatis: item utama di-void", now, free.id]
          );
          if (free.menu_item_id) {
            const freeQty = Math.max(1, free.quantity || 1);
            await tx.run(
              "UPDATE menu_items SET stock = stock + ? WHERE id = ? AND stock IS NOT NULL",
              [freeQty, free.menu_item_id]
            );
          }
        }
      }

      if (replacement && newItemId) {
        await tx.run(
          `INSERT INTO transaction_items
            (id, transaction_id, menu_item_id, menu_item_name, size, base_price, quantity, topping_price, total, sugar, ice, notes, promo_type)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            newItemId,
            id,
            replacement.menuItemId || "",
            replacement.name || "Item pengganti",
            replacement.size === "L" ? "L" : "R",
            replacementPrice,
            replacementQty,
            0,
            replacementTotal,
            null,
            null,
            replacement.note || null,
            normalizePromo(replacement.promoType),
          ]
        );

        // The replacement cup is a real cup, so it leaves stock.
        if (replacement.menuItemId) {
          await tx.run(
            "UPDATE menu_items SET stock = CASE WHEN stock < ? THEN 0 ELSE stock - ? END, is_active = CASE WHEN stock - ? <= 0 THEN 0 ELSE is_active END WHERE id = ? AND stock IS NOT NULL",
            [replacementQty, replacementQty, replacementQty, replacement.menuItemId]
          );
        }
      }

      const active = await tx.all<ActiveItemRow>(
        `SELECT base_price, topping_price, quantity, total, menu_item_id, promo_type
         FROM transaction_items
         WHERE transaction_id = ? AND COALESCE(is_voided, 0) = 0`,
        [id]
      );

      const subtotal = active.reduce((sum, row) => sum + row.total, 0);
      const discount = calculateMenuPromoDiscount(
        active.map((row) => ({
          menuItemId: row.menu_item_id,
          basePrice: row.base_price,
          toppingPrice: row.topping_price,
          quantity: row.quantity,
          promoType: normalizePromo(row.promo_type),
        }))
      );
      const payable = subtotal - discount;
      const ppn = Math.round((payable / (1 + PPN_RATE)) * PPN_RATE);
      const net = payable - ppn;
      const cash = txRow.payment_method === "Tunai" ? txRow.cash_amount || 0 : payable;
      const change = Math.max(0, cash - payable);

      await tx.run(
        `UPDATE transactions
         SET subtotal = ?, discount_amount = ?, ppn_amount = ?, net_amount = ?, grand_total = ?, change_amount = ?
         WHERE id = ?`,
        [subtotal, discount, ppn, net, payable, change, id]
      );

      await tx.run(
        `INSERT INTO transaction_voids
          (id, store_id, transaction_id, transaction_item_id, user_id, item_name, quantity, item_amount, reason,
           replacement_item_id, replacement_name, replacement_amount, difference_amount, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          "void_" + Date.now() + Math.random().toString(36).slice(2),
          txRow.store_id,
          id,
          itemId,
          session.userId,
          item.menu_item_name,
          item.quantity,
          item.total,
          reason,
          replacement?.menuItemId || null,
          replacement?.name || null,
          replacementTotal,
          payable - oldGrand,
          now,
        ]
      );
    });

    const updated = await dbGet<{
      subtotal: number;
      discount_amount: number;
      ppn_amount: number;
      net_amount: number;
      grand_total: number;
      change_amount: number;
    }>(
      "SELECT subtotal, discount_amount, ppn_amount, net_amount, grand_total, change_amount FROM transactions WHERE id = ?",
      [id]
    );

    const voids = await dbAll(
      `SELECT v.*, u.username as user_name
       FROM transaction_voids v
       LEFT JOIN users u ON v.user_id = u.id
       WHERE v.transaction_id = ?
       ORDER BY v.created_at DESC`,
      [id]
    );

    return NextResponse.json({ ok: true, totals: updated, voids });
  } catch (error) {
    console.error("Failed to void item", error);
    return NextResponse.json({ error: "Gagal memproses void" }, { status: 500 });
  }
}
