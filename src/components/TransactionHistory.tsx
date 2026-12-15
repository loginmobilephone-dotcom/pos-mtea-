"use client";

import { useMemo, useState } from "react";
import { formatRupiah } from "@/data/menu";

type CartItemType = {
  id: string;
  menuItemId: string;
  name: string;
  category: string;
  size: "R" | "L";
  basePrice: number;
  toppings: string[];
  toppingPrice: number;
  quantity: number;
  sugar?: string;
  ice?: string;
  notes?: string;
  total: number;
  toppingNames?: string[];
};

type Transaction = {
  id: string;
  items: CartItemType[];
  subtotal: number;
  discountAmount?: number;
  orderMode: string;
  paymentMethod: string;
  cashAmount: number;
  change: number;
  createdAt: string;
  is_voided?: number;
  customerName?: string;
  customerPhone?: string;
};

interface TransactionHistoryProps {
  transactions: Transaction[];
  onAddTransaction?: (tx: Transaction) => void;
}

type Filter = "all" | "today" | "voided";

export default function TransactionHistory({
  transactions,
}: TransactionHistoryProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});

  const list = useMemo(
    () =>
      transactions.map((t) =>
        overrides[t.id] !== undefined
          ? { ...t, is_voided: overrides[t.id] ? 1 : 0 }
          : t
      ),
    [transactions, overrides]
  );

  const today = useMemo(
    () => (typeof window !== "undefined" ? new Date().toDateString() : ""),
    []
  );

  const counts = useMemo(
    () => ({
      all: list.filter((t) => !t.is_voided).length,
      today: list.filter(
        (t) =>
          !t.is_voided && new Date(t.createdAt).toDateString() === today
      ).length,
      voided: list.filter((t) => t.is_voided).length,
    }),
    [list, today]
  );

  const filtered = useMemo(() => {
    if (filter === "voided") return list.filter((t) => t.is_voided);
    const active = list.filter((t) => !t.is_voided);
    if (filter === "today") {
      return active.filter(
        (t) => new Date(t.createdAt).toDateString() === today
      );
    }
    return active;
  }, [list, filter, today]);

  const total = useMemo(
    () => filtered.reduce((sum, t) => sum + t.subtotal, 0),
    [filtered]
  );

  const totalDiscount = useMemo(
    () => filtered.reduce((sum, t) => sum + (t.discountAmount || 0), 0),
    [filtered]
  );

  const handleVoid = async (id: string, currentlyVoided: boolean) => {
    const next = !currentlyVoided;
    setOverrides((prev) => ({ ...prev, [id]: next }));
    try {
      await fetch(`/api/transactions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_voided: next }),
      });
    } catch {
      setOverrides((prev) => ({ ...prev, [id]: currentlyVoided }));
    }
  };

  const tabs: { key: Filter; label: string }[] = [
    { key: "all", label: "Semua" },
    { key: "today", label: "Hari Ini" },
    { key: "voided", label: "Dibatalkan" },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Riwayat Transaksi</h3>
          <p className="text-[11px] text-slate-400">
            Transaksi terakhir pada perangkat ini
          </p>
        </div>
        <div className="flex gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                filter === tab.key
                  ? tab.key === "voided"
                    ? "bg-red-600 text-white"
                    : "bg-green-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
              <span
                className={`rounded-full px-1.5 text-[10px] font-bold ${
                  filter === tab.key
                    ? "bg-white/20"
                    : "bg-white text-slate-500"
                }`}
              >
                {counts[tab.key]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between bg-slate-50/70 px-4 py-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {filter === "voided" ? "Total Dibatalkan" : "Total Omzet"}
          </p>
          <p className="text-lg font-bold tracking-tight text-green-900">
            {formatRupiah(total)}
          </p>
        </div>
        <div className="text-right">
          {filter === "voided" ? null : (
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Diskon promo: {formatRupiah(totalDiscount)}
            </p>
          )}
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {filtered.length} transaksi
          </p>
          <p className="text-xs text-slate-400">{today}</p>
        </div>
      </div>

      <div className="max-h-80 overflow-y-auto p-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="mb-2 text-2xl">🧾</div>
            <p className="text-sm font-semibold text-slate-700">
              Belum ada transaksi
            </p>
            <p className="text-xs text-slate-400">
              Transaksi baru akan tampil di sini.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((tx) => (
              <div
                key={tx.id}
                className={`rounded-xl border p-3 ${
                  tx.is_voided
                    ? "border-red-100 bg-red-50/60"
                    : "border-slate-100 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-700">
                        #{tx.id.slice(-6)}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(tx.createdAt).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      {!!tx.is_voided && (
                        <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                          DIBATALKAN
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {tx.orderMode} · {tx.paymentMethod} · {tx.items.length > 0 ? `${tx.items.length} item` : "tanpa item"}
                    </p>
                    {(tx.customerName || tx.customerPhone) && (
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        👤 {tx.customerName || "-"}
                        {tx.customerPhone ? ` · ${tx.customerPhone}` : ""}
                      </p>
                    )}
                    {(tx.discountAmount || 0) > 0 && (
                      <p className="mt-0.5 text-[11px] font-medium text-amber-600">
                        Diskon promo −{formatRupiah(tx.discountAmount || 0)}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-sm font-bold text-slate-900">
                      {formatRupiah(tx.subtotal)}
                    </span>
                    {!tx.is_voided ? (
                      <button
                        onClick={() => handleVoid(tx.id, false)}
                        className="rounded-md px-2 py-0.5 text-[10px] font-medium text-red-600 transition hover:bg-red-100"
                      >
                        Batalkan
                      </button>
                    ) : (
                      <button
                        onClick={() => handleVoid(tx.id, true)}
                        className="rounded-md px-2 py-0.5 text-[10px] font-medium text-green-700 transition hover:bg-green-100"
                      >
                        Kembalikan
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {tx.items.slice(0, 4).map((item) => (
                    <span
                      key={item.id}
                      className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600"
                    >
                      {item.name} ×{item.quantity}
                    </span>
                  ))}
                  {tx.items.length > 4 && (
                    <span className="text-[10px] text-slate-400">
                      +{tx.items.length - 4} lain
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}