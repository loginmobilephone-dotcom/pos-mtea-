import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { getDb, ensureInit } from "@/lib/init-db";
import { PosSession } from "@/lib/session";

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
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  const storeId = searchParams.get("storeId");

  try {
    await ensureInit();
    const db = getDb();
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

    const summary = db
      .prepare(
        `SELECT 
          COUNT(*) as count,
          SUM(grand_total) as total_revenue,
          SUM(ppn_amount) as total_ppn,
          SUM(net_amount) as total_net
         FROM transactions t ${where}`
      )
      .get(...params) as {
        count: number;
        total_revenue: number;
        total_ppn: number;
        total_net: number;
      };

    const voidedWhere = where.replace("t.is_voided = 0", "t.is_voided = 1");
    const voidedSummary = db
      .prepare(
        `SELECT COUNT(*) as count, SUM(grand_total) as total_revenue
         FROM transactions t ${voidedWhere}`
      )
      .get(...params) as {
        count: number;
        total_revenue: number;
      };

    const paymentBreakdown = db
      .prepare(
        `SELECT payment_method, COUNT(*) as count, SUM(grand_total) as total
         FROM transactions t ${where}
         GROUP BY payment_method`
      )
      .all(...params) as {
        payment_method: string;
        count: number;
        total: number;
      }[];

    const recentTransactions = db
      .prepare(
        `SELECT t.*, u.username as cashier_name
         FROM transactions t
         JOIN users u ON t.user_id = u.id
         ${where}
         ORDER BY t.created_at DESC LIMIT 20`
      )
      .all(...params);

    db.close();
    return NextResponse.json({
      summary: {
        count: summary.count || 0,
        totalRevenue: summary.total_revenue || 0,
        totalPPN: summary.total_ppn || 0,
        totalNet: summary.total_net || 0,
      },
      voided: {
        count: voidedSummary.count || 0,
        totalRevenue: voidedSummary.total_revenue || 0,
      },
      paymentBreakdown,
      recentTransactions,
    });
  } catch {
    return NextResponse.json({
      summary: { count: 0, totalRevenue: 0, totalPPN: 0, totalNet: 0 },
      paymentBreakdown: [],
      recentTransactions: [],
    });
  }
}
