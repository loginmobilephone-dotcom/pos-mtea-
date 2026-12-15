import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { ensureInit } from "@/lib/init-db";
import { PosSession } from "@/lib/session";
import { dbGet, dbAll } from "@/lib/db";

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
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  const storeId = searchParams.get("storeId");

  try {
    await ensureInit();
    let where = "WHERE t.is_voided = 0";
    const params: (string | number)[] = [];

    if (session.role !== "admin") {
      where += " AND t.store_id = ?";
      params.push(session.storeId);
    } else if (storeId) {
      where += " AND t.store_id = ?";
      params.push(storeId);
    }

    if (startDate) {
      where += " AND date(t.created_at) >= ?";
      params.push(startDate);
    }
    if (endDate) {
      where += " AND date(t.created_at) <= ?";
      params.push(endDate);
    }

    const summary = (await dbGet(
      `SELECT 
        COUNT(*) as count,
        SUM(grand_total) as total_revenue,
        SUM(ppn_amount) as total_ppn,
        SUM(net_amount) as total_net
       FROM transactions t ${where}`,
      params
    )) as {
      count: number;
      total_revenue: number;
      total_ppn: number;
      total_net: number;
    };

    const voidedWhere = where.replace("t.is_voided = 0", "t.is_voided = 1");
    const voidedSummary = (await dbGet(
      `SELECT COUNT(*) as count, SUM(grand_total) as total_revenue
       FROM transactions t ${voidedWhere}`,
      params
    )) as {
      count: number;
      total_revenue: number;
    };

    const paymentBreakdown = (await dbAll(
      `SELECT payment_method, COUNT(*) as count, SUM(grand_total) as total
       FROM transactions t ${where}
       GROUP BY payment_method`,
      params
    )) as {
      payment_method: string;
      count: number;
      total: number;
    }[];

    const recentTransactions = await dbAll(
      `SELECT t.*, u.username as cashier_name
       FROM transactions t
       JOIN users u ON t.user_id = u.id
       ${where}
       ORDER BY t.created_at DESC LIMIT 20`,
      params
    );

    const itemsSold = (await dbAll(
      `SELECT ti.menu_item_name as name,
              SUM(ti.quantity) as qty,
              SUM(ti.total) as total
       FROM transaction_items ti
       JOIN transactions t ON ti.transaction_id = t.id
       ${where} AND COALESCE(ti.is_voided, 0) = 0
       GROUP BY ti.menu_item_name
       ORDER BY qty DESC, name ASC`,
      params
    )) as { name: string; qty: number; total: number }[];

    let itemVoids = { count: 0, total: 0, replacementTotal: 0 };
    try {
      const voidSummary = (await dbGet(
        `SELECT COUNT(*) as count,
                COALESCE(SUM(v.item_amount), 0) as total,
                COALESCE(SUM(v.replacement_amount), 0) as replacement_total
         FROM transaction_voids v
         JOIN transactions t ON v.transaction_id = t.id
         ${where}`,
        params
      )) as {
        count: number;
        total: number;
        replacement_total: number;
      };
      itemVoids = {
        count: voidSummary?.count || 0,
        total: voidSummary?.total || 0,
        replacementTotal: voidSummary?.replacement_total || 0,
      };
    } catch {
      // Table not available yet
    }

    return NextResponse.json({
      itemVoids,
      summary: {
        count: summary?.count || 0,
        totalRevenue: summary?.total_revenue || 0,
        totalPPN: summary?.total_ppn || 0,
        totalNet: summary?.total_net || 0,
      },
      voided: {
        count: voidedSummary?.count || 0,
        totalRevenue: voidedSummary?.total_revenue || 0,
      },
      paymentBreakdown,
      itemsSold,
      recentTransactions,
    });
  } catch {
    return NextResponse.json({
      summary: { count: 0, totalRevenue: 0, totalPPN: 0, totalNet: 0 },
      paymentBreakdown: [],
      itemsSold: [],
      recentTransactions: [],
      itemVoids: { count: 0, total: 0, replacementTotal: 0 },
    });
  }
}