"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import Loader from "@/components/ui/Loader";
import EmptyState from "@/components/ui/EmptyState";
import { formatRupiah, SHOP_NAME } from "@/data/menu";
import { buildSalesReportLines } from "@/lib/report-lines";
import { printDocument } from "@/lib/print";
import { getOpenShift } from "@/lib/shift";

type Transaction = {
  id: string;
  store_id: string;
  user_id: string;
  order_mode: string;
  payment_method: string;
  subtotal: number;
  discount_amount?: number;
  ppn_amount: number;
  net_amount: number;
  grand_total: number;
  cash_amount: number;
  change_amount: number;
  created_at: string;
  cashier_name: string;
  is_voided?: number;
  items?: Array<{
    menu_item_name?: string;
    name?: string;
    quantity: number;
    total: number;
  }>;
};

const TX_KEY = "mtea_pos_transactions";

function aggregateItems(txs: Transaction[]) {
  const map = new Map<string, { name: string; qty: number; total: number }>();
  for (const t of txs) {
    for (const it of t.items || []) {
      const name = it.menu_item_name || it.name || "Lainnya";
      const cur = map.get(name) || { name, qty: 0, total: 0 };
      cur.qty += it.quantity || 0;
      cur.total += it.total || 0;
      map.set(name, cur);
    }
  }
  return [...map.values()].sort((a, b) => b.qty - a.qty);
}

export default function LaporanPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [voided, setVoided] = useState<{ count: number; totalRevenue: number }>(
    { count: 0, totalRevenue: 0 }
  );
  const [dateFilter, setDateFilter] = useState<"today" | "month" | "custom">(
    "today"
  );
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [itemsSold, setItemsSold] = useState<
    { name: string; qty: number; total: number }[]
  >([]);
  const [itemVoids, setItemVoids] = useState({
    count: 0,
    total: 0,
    replacementTotal: 0,
  });
  const [loading, setLoading] = useState(true);

  const today =
    typeof window !== "undefined"
      ? new Date().toISOString().slice(0, 10)
      : "";

  const range = useMemo(() => {
    if (dateFilter === "today") return { start: today, end: today };
    if (dateFilter === "month")
      return { start: today.slice(0, 7) + "-01", end: today };
    return { start: startDate, end: endDate };
  }, [dateFilter, today, startDate, endDate]);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (range.start) params.set("startDate", range.start);
      if (range.end) params.set("endDate", range.end);

      let serverTx: Transaction[] = [];
      let serverVoided = { count: 0, totalRevenue: 0 };
      let serverItems: { name: string; qty: number; total: number }[] = [];
      try {
        const res = await fetch(`/api/reports/summary?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          serverTx = data.recentTransactions || [];
          serverVoided = data.voided || { count: 0, totalRevenue: 0 };
          serverItems = data.itemsSold || [];
          setItemVoids(
            data.itemVoids || { count: 0, total: 0, replacementTotal: 0 }
          );
        }
      } catch {}

      if (serverTx.length > 0) {
        setTransactions(serverTx);
        setVoided(serverVoided);
        setItemsSold(
          serverItems.length > 0 ? serverItems : aggregateItems(serverTx)
        );
      } else {
        // Fallback: demo transactions persisted locally
        let local: Transaction[] = [];
        try {
          const raw = localStorage.getItem(TX_KEY);
          if (raw) local = JSON.parse(raw);
        } catch {}
        const inRange = local.filter((t) => {
          const d = (t.created_at || "").slice(0, 10);
          if (range.start && d < range.start) return false;
          if (range.end && d > range.end) return false;
          return true;
        });
        const active = inRange.filter((t) => !t.is_voided);
        const voidedTx = inRange.filter((t) => t.is_voided);
        setTransactions(active);
        setItemsSold(aggregateItems(active));
        setVoided({
          count: voidedTx.length,
          totalRevenue: voidedTx.reduce((s, t) => s + t.grand_total, 0),
        });
      }
    } finally {
      setLoading(false);
    }
  }, [range.start, range.end]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchReport();
  }, [fetchReport]);

  const summary = useMemo(() => {
    const totalRevenue = transactions.reduce(
      (sum, t) => sum + t.grand_total,
      0
    );
    const totalDiscount = transactions.reduce(
      (sum, t) => sum + (t.discount_amount || 0),
      0
    );
    const totalPPN = transactions.reduce((sum, t) => sum + t.ppn_amount, 0);
    const totalNet = transactions.reduce((sum, t) => sum + t.net_amount, 0);
    const count = transactions.length;
    const paymentBreakdown: Record<string, { count: number; total: number }> =
      {};
    transactions.forEach((t) => {
      if (!paymentBreakdown[t.payment_method]) {
        paymentBreakdown[t.payment_method] = { count: 0, total: 0 };
      }
      paymentBreakdown[t.payment_method].count += 1;
      paymentBreakdown[t.payment_method].total += t.grand_total;
    });
    return {
      totalRevenue,
      totalDiscount,
      totalPPN,
      totalNet,
      count,
      paymentBreakdown,
    };
  }, [transactions]);

  const handlePrintReport = () => {
    const openShift = getOpenShift();
    const isToday = dateFilter === "today";
    const periodLabel = isToday
      ? new Date().toLocaleDateString("id-ID", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : dateFilter === "month"
      ? new Date().toLocaleDateString("id-ID", {
          month: "long",
          year: "numeric",
        })
      : `${startDate || "-"} s/d ${endDate || "-"}`;

    const cashSales = transactions
      .filter((t) => t.payment_method === "Tunai")
      .reduce((s, t) => s + t.grand_total, 0);

    printDocument(
      "Laporan Penjualan",
      buildSalesReportLines({
        storeName: SHOP_NAME,
        title: isToday ? "LAPORAN PENJUALAN HARIAN" : "LAPORAN PENJUALAN",
        periodLabel,
        transactions,
        itemsSold,
        openingCash: isToday && openShift ? openShift.openingCash : undefined,
        expectedCash:
          isToday && openShift ? openShift.openingCash + cashSales : undefined,
        cashier: openShift?.openedBy,
      })
    );
  };

  const rangeLabel =
    dateFilter === "today"
      ? "Hari Ini"
      : dateFilter === "month"
      ? "Bulan Ini"
      : "Custom";

  return (
    <div className="mx-auto max-w-6xl animate-fade-in">
      <PageHeader
        icon="📊"
        title="Laporan Keuangan"
        subtitle="Ringkasan omzet, PPN, dan riwayat transaksi."
        actions={
          <button
            onClick={handlePrintReport}
            disabled={transactions.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-green-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-green-900/20 transition hover:bg-green-800 disabled:opacity-50"
          >
            <span aria-hidden>🖨️</span> Cetak / PDF
          </button>
        }
      />

      {/* Filters */}
      <div className="mb-5 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-slate-100 p-1">
            {(["today", "month", "custom"] as const).map((key) => (
              <button
                key={key}
                onClick={() => setDateFilter(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  dateFilter === key
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {key === "today"
                  ? "Hari Ini"
                  : key === "month"
                  ? "Bulan Ini"
                  : "Custom"}
              </button>
            ))}
          </div>
          {dateFilter === "custom" && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
              />
              <span className="text-xs text-slate-400">s/d</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
              />
            </div>
          )}
          <span className="ml-auto rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-500">
            {rangeLabel}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <Loader label="Memuat laporan..." />
        </div>
      ) : (
        <>
          {/* Summary */}
          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
            <StatCard
              label="Total Omzet"
              value={formatRupiah(summary.totalRevenue)}
              hint={`${summary.count} transaksi`}
              icon="💰"
            />
            <StatCard
              label="Diskon Promo"
              value={formatRupiah(summary.totalDiscount)}
              hint="Potongan promo"
              icon="🏷️"
              tone="amber"
            />
            <StatCard
              label="PPN Terkumpul"
              value={formatRupiah(summary.totalPPN)}
              hint="PPN 11% termasuk"
              icon="🧾"
              tone="amber"
            />
            <StatCard
              label="Omzet Bersih"
              value={formatRupiah(summary.totalNet)}
              hint="Sebelum pajak"
              icon="📈"
              tone="slate"
            />
            <StatCard
              label="Rata-rata"
              value={
                summary.count > 0
                  ? formatRupiah(
                      Math.round(summary.totalRevenue / summary.count)
                    )
                  : formatRupiah(0)
              }
              hint="Per transaksi"
              icon="⚖️"
              tone="slate"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* Payment breakdown */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <h3 className="mb-3 text-sm font-bold text-slate-900">
                Metode Pembayaran
              </h3>
              {Object.keys(summary.paymentBreakdown).length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  Belum ada data
                </p>
              ) : (
                <div className="space-y-2">
                  {Object.entries(summary.paymentBreakdown).map(
                    ([method, data]) => {
                      const pct =
                        summary.totalRevenue > 0
                          ? Math.round((data.total / summary.totalRevenue) * 100)
                          : 0;
                      return (
                        <div key={method}>
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-700">
                              {method}
                            </span>
                            <span className="text-slate-500">
                              {formatRupiah(data.total)}
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-green-700"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              )}

              <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Void item</span>
                  <span className="text-xs font-semibold text-red-600">
                    {itemVoids.count} · {formatRupiah(itemVoids.total)}
                  </span>
                </div>
                {itemVoids.replacementTotal > 0 && (
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-xs text-slate-500">
                      Item pengganti
                    </span>
                    <span className="text-xs font-semibold text-green-700">
                      +{formatRupiah(itemVoids.replacementTotal)}
                    </span>
                  </div>
                )}
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    Transaksi dibatalkan
                  </span>
                  <span className="text-xs font-semibold text-red-600">
                    {voided.count} · {formatRupiah(voided.totalRevenue)}
                  </span>
                </div>
              </div>
            </div>

            {/* Z report */}
            <div className="rounded-2xl bg-gradient-to-br from-green-950 via-green-900 to-emerald-800 p-5 text-white shadow-md lg:col-span-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Z-Report · {rangeLabel}</h3>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-emerald-100 ring-1 ring-white/10">
                  {summary.count} transaksi
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-emerald-200/70">
                    Omzet
                  </p>
                  <p className="mt-1 text-xl font-bold">
                    {formatRupiah(summary.totalRevenue)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-emerald-200/70">
                    Diskon Promo
                  </p>
                  <p className="mt-1 text-xl font-bold">
                    {formatRupiah(summary.totalDiscount)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-emerald-200/70">
                    PPN
                  </p>
                  <p className="mt-1 text-xl font-bold">
                    {formatRupiah(summary.totalPPN)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-emerald-200/70">
                    Bersih
                  </p>
                  <p className="mt-1 text-xl font-bold">
                    {formatRupiah(summary.totalNet)}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-[11px] text-emerald-200/60">
                {typeof window !== "undefined"
                  ? new Date().toLocaleDateString("id-ID", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })
                  : ""}
              </p>
            </div>
          </div>

          {/* Items sold */}
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <h3 className="text-sm font-bold text-slate-900">
                Menu Terjual
              </h3>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                {itemsSold.reduce((s, i) => s + i.qty, 0)} item
              </span>
            </div>
            {itemsSold.length === 0 ? (
              <EmptyState
                icon="🧋"
                title="Belum ada item terjual"
                description="Rincian minuman yang terjual akan tampil di sini."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-[11px] uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-2.5 font-semibold">Menu</th>
                      <th className="px-4 py-2.5 text-right font-semibold">
                        Terjual
                      </th>
                      <th className="px-4 py-2.5 text-right font-semibold">
                        Subtotal
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {itemsSold.map((it) => (
                      <tr key={it.name} className="transition hover:bg-slate-50/60">
                        <td className="px-4 py-2.5 font-medium text-slate-800">
                          {it.name}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                          {it.qty}
                        </td>
                        <td className="px-4 py-2.5 text-right text-slate-600">
                          {formatRupiah(it.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-slate-200 bg-slate-50/70 font-bold text-slate-900">
                      <td className="px-4 py-2.5">Total</td>
                      <td className="px-4 py-2.5 text-right">
                        {itemsSold.reduce((s, i) => s + i.qty, 0)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatRupiah(
                          itemsSold.reduce((s, i) => s + i.total, 0)
                        )}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>

          {/* Transactions */}
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-4 py-3">
              <h3 className="text-sm font-bold text-slate-900">
                Riwayat Transaksi
              </h3>
            </div>
            {transactions.length === 0 ? (
              <EmptyState
                icon="📊"
                title="Belum ada transaksi"
                description="Tidak ada transaksi pada rentang tanggal ini."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-[11px] uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-2.5 font-semibold">Waktu</th>
                      <th className="px-4 py-2.5 font-semibold">ID</th>
                      <th className="px-4 py-2.5 font-semibold">Kasir</th>
                      <th className="px-4 py-2.5 font-semibold">Metode</th>
                      <th className="px-4 py-2.5 text-right font-semibold">
                        Subtotal
                      </th>
                      <th className="px-4 py-2.5 text-right font-semibold">
                        Diskon
                      </th>
                      <th className="px-4 py-2.5 text-right font-semibold">
                        Total
                      </th>
                      <th className="px-4 py-2.5 text-right font-semibold">
                        PPN
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {transactions.map((tx) => {
                      const d = new Date(tx.created_at);
                      return (
                        <tr
                          key={tx.id}
                          className="transition hover:bg-slate-50/60"
                        >
                          <td className="px-4 py-2.5 text-slate-600">
                            {d.toLocaleTimeString("id-ID", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-xs text-slate-500">
                            #{tx.id.slice(-6)}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-slate-600">
                            {tx.cashier_name || "—"}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-slate-600">
                            {tx.order_mode} · {tx.payment_method}
                          </td>
                          <td className="px-4 py-2.5 text-right text-slate-600">
                            {formatRupiah(tx.subtotal)}
                          </td>
                          <td
                            className={`px-4 py-2.5 text-right ${
                              (tx.discount_amount || 0) > 0
                                ? "font-medium text-amber-600"
                                : "text-slate-400"
                            }`}
                          >
                            {(tx.discount_amount || 0) > 0
                              ? `−${formatRupiah(tx.discount_amount || 0)}`
                              : "—"}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                            {formatRupiah(tx.grand_total)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-xs text-slate-500">
                            {formatRupiah(tx.ppn_amount)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}