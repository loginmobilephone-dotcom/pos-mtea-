import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { getDb, ensureInit } from "@/lib/init-db";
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
    const db = getDb();

    const tx = db
      .prepare(
        "SELECT t.*, u.username as cashier_name FROM transactions t JOIN users u ON t.user_id = u.id WHERE t.id = ?"
      )
      .get(id) as {
        id: string;
        store_id: string;
        subtotal: number;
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
      } | undefined;
    if (!tx) {
      db.close();
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }
    if (session.role !== "admin" && tx.store_id !== session.storeId) {
      db.close();
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const items = db
      .prepare(
        "SELECT * FROM transaction_items WHERE transaction_id = ?"
      )
      .all(id) as Array<{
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
      }>;

    const itemsWithToppings = items.map((item) => {
      const toppings = db
        .prepare(
          "SELECT topping_id, topping_name, price FROM transaction_toppings WHERE transaction_item_id = ?"
        )
        .all(item.id) as Array<{
          topping_id: string;
          topping_name: string;
          price: number;
        }>;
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
      };
    });

    db.close();
    return NextResponse.json({
      id: tx.id,
      items: itemsWithToppings,
      subtotal: tx.subtotal,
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
    const db = getDb();

    const tx = db
      .prepare("SELECT * FROM transactions WHERE id = ?")
      .get(id) as { store_id: string } | undefined;
    if (!tx) {
      db.close();
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }
    if (session.role !== "admin" && tx.store_id !== session.storeId) {
      db.close();
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    db.prepare("UPDATE transactions SET is_voided = ? WHERE id = ?").run(
      is_voided ? 1 : 0,
      id
    );
    db.close();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}