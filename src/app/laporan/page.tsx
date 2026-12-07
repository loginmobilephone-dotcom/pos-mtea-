"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { formatRupiah } from "@/data/menu";

type Transaction = {
  id: string;
  store_id: string;
  user_id: string;
  order_mode: string;
  payment_method: string;
  subtotal: number;
  ppn_amount: number;
  net_amount: number;
  grand_total: number;
  cash_amount: number;
  change_amount: number;
  created_at: string;
  cashier_name: string;
};

type Store = {
  id: string;
  name: string;
  address: string;
  phone: string;
  tagline: string;
  logo_url: string;
  ppn_rate: number;
  is_active: number;
  created_at: string;
};

export default function LaporanPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [voided, setVoided] = useState<{ count: number; totalRevenue: number }>({ count: 0, totalRevenue: 0 });
  const [dateFilter, setDateFilter] = useState<"today" | "month" | "custom">("today");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedStore, setSelectedStore] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const today =
    typeof window !== "undefined"
      ? new Date().toISOString().slice(0, 10)
      : "";

  useEffect(() => {
    const loadStores = async () => {
      try {
        const res = await fetch("/api/stores");
        if (res.ok) setStores(await res.json());
      } catch (err) {
        console.error("Failed to load stores", err);
      }
    };
    loadStores();
  }, []);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (dateFilter === "today") {
        params.set("startDate", today);
        params.set("endDate", today);
      } else if (dateFilter === "month") {
        params.set("startDate", today.slice(0, 7) + "-01");
        params.set("endDate", today);
      } else if (dateFilter === "custom" && startDate && endDate) {
        params.set("startDate", startDate);
        params.set("endDate", endDate);
      }
      if (selectedStore) params.set("storeId", selectedStore);

      const res = await fetch(`/api/reports/summary?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.recentTransactions || []);
        setVoided(data.voided || { count: 0, totalRevenue: 0 });
      }
    } catch (err) {
      console.error("Failed to load report", err);
    } finally {
      setLoading(false);
    }
  }, [dateFilter, startDate, endDate, selectedStore, today]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchReport();
  }, [fetchReport]);

  const summary = useMemo(() => {
    const totalRevenue = transactions.reduce((sum, t) => sum + t.grand_total, 0);
    const totalPPN = transactions.reduce((sum, t) => sum + t.ppn_amount, 0);
    const totalNet = transactions.reduce((sum, t) => sum + t.net_amount, 0);
    const count = transactions.length;
    const paymentBreakdown: Record<string, { count: number; total: number }> = {};
    transactions.forEach((t) => {
      if (!paymentBreakdown[t.payment_method]) {
        paymentBreakdown[t.payment_method] = { count: 0, total: 0 };
      }
      paymentBreakdown[t.payment_method].count += 1;
      paymentBreakdown[t.payment_method].total += t.grand_total;
    });
    return { totalRevenue, totalPPN, totalNet, count, paymentBreakdown };
  }, [transactions]);

  const handleExportCSV = () => {
    const headers = ["Tanggal", "Waktu", "ID Transaksi", "Toko", "Mode", "Pembayaran", "Subtotal", "PPN 11%", "Net", "Total", "Items"];
    const rows = transactions.map((t) => {
      const d = new Date(t.created_at);
      const dateStr = d.toLocaleDateString("id-ID");
      const timeStr = d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      return [
        dateStr,
        timeStr,
        t.id,
        t.cashier_name,
        t.order_mode,
        t.payment_method,
        t.subtotal,
        t.ppn_amount,
        t.net_amount,
        t.grand_total,
        "",
      ];
    });
    const csvContent = [
      headers.join(","),
      ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `laporan-${dateFilter}-${today}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center">
        <div className="text-green-900 font-medium">Memuat laporan...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-green-50 text-green-900 p-4 md:p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-3">
        <div>
          <h1 className="text-2xl font-bold">Laporan Keuangan</h1>
          <p className="text-green-600 text-sm">PPN 11%, omzet, dan riwayat transaksi per toko</p>
        </div>
        <button
          onClick={handleExportCSV}
          className="bg-green-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-800 flex items-center gap-2"
        >
          📥 Export CSV
        </button>
      </div>

      {/* Store + Date Filter */}
      <div className="bg-white rounded-xl border border-green-100 p-4 mb-6 shadow-sm">
        <div className="flex flex-wrap gap-4 items-center">
          <label className="text-sm font-medium text-green-700">Toko</label>
          <select
            value={selectedStore}
            onChange={(e) => setSelectedStore(e.target.value)}
            className="px-3 py-1.5 rounded border border-green-200 bg-white text-sm text-green-900"
          >
            <option value="">Semua Toko</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <label className="text-sm font-medium text-green-700">Rentang Tanggal</label>
          <div className="flex gap-2">
            {["today", "month", "custom"].map((key) => (
              <button
                key={key}
                onClick={() => setDateFilter(key as "today" | "month" | "custom")}
                className={`px-3 py-1.5 rounded text-xs font-medium transition ${
                  dateFilter === key
                    ? "bg-green-900 text-white"
                    : "bg-white border border-green-200 text-green-700 hover:bg-green-50"
                }`}
              >
                {key === "today" ? "Hari Ini" : key === "month" ? "Bulan Ini" : "Custom"}
              </button>
            ))}
          </div>
          {dateFilter === "custom" && (
            <div className="flex gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2 py-1.5 rounded border border-green-200 bg-white text-sm text-green-900"
              />
              <span className="text-xs text-green-500">sampai</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2 py-1.5 rounded border border-green-200 bg-white text-sm text-green-900"
              />
            </div>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-green-100 p-4 shadow-sm">
          <p className="text-xs text-green-500 uppercase font-semibold">Total Omzet</p>
          <p className="text-2xl font-bold text-green-900">{formatRupiah(summary.totalRevenue)}</p>
        </div>
        <div className="bg-white rounded-xl border border-green-100 p-4 shadow-sm">
          <p className="text-xs text-green-500 uppercase font-semibold">PPN Terkumpul (11%)</p>
          <p className="text-2xl font-bold text-green-900">{formatRupiah(summary.totalPPN)}</p>
        </div>
        <div className="bg-white rounded-xl border border-green-100 p-4 shadow-sm">
          <p className="text-xs text-green-500 uppercase font-semibold">Jumlah Transaksi</p>
          <p className="text-2xl font-bold text-green-900">{summary.count}</p>
        </div>
        <div className="bg-white rounded-xl border border-green-100 p-4 shadow-sm">
          <p className="text-xs text-green-500 uppercase font-semibold">Rata-rata per Transaksi</p>
          <p className="text-2xl font-bold text-green-900">
            {summary.count > 0 ? formatRupiah(Math.round(summary.totalRevenue / summary.count)) : "Rp0"}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-red-100 p-4 shadow-sm">
          <p className="text-xs text-red-500 uppercase font-semibold">Transaksi Dibatalkan</p>
          <p className="text-2xl font-bold text-red-900">{voided.count}</p>
          <p className="text-xs text-red-500 mt-1">{formatRupiah(voided.totalRevenue)}</p>
        </div>
      </div>

      {/* Payment Method Breakdown */}
      <div className="bg-white rounded-xl border border-green-100 p-4 mb-6 shadow-sm">
        <h3 className="text-sm font-bold text-green-900 mb-3">Rincian Metode Pembayaran</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-green-100">
                <th className="pb-2 text-green-600 font-semibold">Metode</th>
                <th className="pb-2 text-green-600 font-semibold text-right">Jumlah</th>
                <th className="pb-2 text-green-600 font-semibold text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(summary.paymentBreakdown).map(([method, data]) => (
                <tr key={method} className="border-b border-green-50">
                  <td className="py-2 text-green-800">{method}</td>
                  <td className="py-2 text-right text-green-800">{data.count}</td>
                  <td className="py-2 text-right text-green-800 font-medium">{formatRupiah(data.total)}</td>
                </tr>
              ))}
              <tr className="border-t border-green-100 font-bold">
                <td className="py-2 text-green-900">Total</td>
                <td className="py-2 text-right text-green-900">{summary.count}</td>
                <td className="py-2 text-right text-green-900">{formatRupiah(summary.totalRevenue)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction List */}
      <div className="bg-white rounded-xl border border-green-100 p-4 shadow-sm">
        <h3 className="text-sm font-bold text-green-900 mb-3">Riwayat Transaksi</h3>
        {transactions.length === 0 ? (
          <div className="text-center py-8 text-green-500 text-sm">
            Belum ada transaksi pada rentang tanggal yang dipilih.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-green-100">
                  <th className="pb-2 text-green-600 font-semibold">Waktu</th>
                  <th className="pb-2 text-green-600 font-semibold">ID Transaksi</th>
                  <th className="pb-2 text-green-600 font-semibold">Kasir</th>
                  <th className="pb-2 text-green-600 font-semibold">Mode</th>
                  <th className="pb-2 text-green-600 font-semibold">Pembayaran</th>
                  <th className="pb-2 text-green-600 font-semibold text-right">Total</th>
                  <th className="pb-2 text-green-600 font-semibold text-right">PPN</th>
                  <th className="pb-2 text-green-600 font-semibold text-right">Net</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => {
                  const d = new Date(tx.created_at);
                  const timeStr = d.toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                  return (
                    <tr key={tx.id} className="border-b border-green-50">
                      <td className="py-2 text-green-800">{timeStr}</td>
                      <td className="py-2 text-green-800 font-mono text-xs">{tx.id}</td>
                      <td className="py-2 text-green-800 text-xs">{tx.cashier_name}</td>
                      <td className="py-2 text-green-800 text-xs">{tx.order_mode}</td>
                      <td className="py-2 text-green-800 text-xs">{tx.payment_method}</td>
                      <td className="py-2 text-right text-green-900 font-medium">{formatRupiah(tx.grand_total)}</td>
                      <td className="py-2 text-right text-green-600 text-xs">{formatRupiah(tx.ppn_amount)}</td>
                      <td className="py-2 text-right text-green-600 text-xs">{formatRupiah(tx.net_amount)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Z-Report (Daily Summary) */}
      {dateFilter === "today" && (
        <div className="mt-6 bg-green-900 rounded-xl p-5 text-white shadow-md">
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
            🧾 Z-Report (Ringkasan Harian)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-green-300">Tanggal</p>
              <p className="text-lg font-bold">
                {typeof window !== "undefined"
                  ? new Date().toLocaleDateString("id-ID", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  : "-"}
              </p>
            </div>
            <div>
              <p className="text-xs text-green-300">Total Transaksi</p>
              <p className="text-lg font-bold">{summary.count}</p>
            </div>
            <div className="md:col-span-2">
              <p className="text-xs text-green-300">Total Omzet Hari Ini</p>
              <p className="text-2xl font-bold">{formatRupiah(summary.totalRevenue)}</p>
            </div>
            <div>
              <p className="text-xs text-green-300">PPN Terkumpul</p>
              <p className="text-lg font-bold">{formatRupiah(summary.totalPPN)}</p>
            </div>
            <div>
              <p className="text-xs text-green-300">Omzet Bersih (Sebelum Pajak)</p>
              <p className="text-lg font-bold">{formatRupiah(summary.totalNet)}</p>
            </div>
            <div>
              <p className="text-xs text-red-300">Transaksi Dibatalkan</p>
              <p className="text-lg font-bold text-red-400">{voided.count}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
