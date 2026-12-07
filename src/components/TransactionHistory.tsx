"use client";

import { useState, useMemo } from "react";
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
  orderMode: string;
  paymentMethod: string;
  cashAmount: number;
  change: number;
  createdAt: string;
  is_voided?: number;
};

interface TransactionHistoryProps {
  transactions: Transaction[];
  onAddTransaction?: (tx: Transaction) => void;
}

export default function TransactionHistory({
  transactions,
}: TransactionHistoryProps) {
  const [filter, setFilter] = useState<"all" | "today" | "voided">("all");

  const today = useMemo(() => {
    if (typeof window === "undefined") return "";
    return new Date().toDateString();
  }, []);

  const activeTxns = useMemo(
    () => transactions.filter((t) => !t.is_voided),
    [transactions]
  );

  const filtered = useMemo(() => {
    if (filter === "today" && today) {
      return activeTxns.filter(
        (t) => new Date(t.createdAt).toDateString() === today
      );
    }
    if (filter === "voided") {
      return transactions.filter((t) => t.is_voided);
    }
    return activeTxns;
  }, [transactions, filter, today, activeTxns]);

  const dailyTotal = useMemo(() => {
    return filtered.reduce((sum, t) => sum + t.subtotal, 0);
  }, [filtered]);

  const handleVoid = async (id: string, currentlyVoided: boolean) => {
    try {
      const res = await fetch(`/api/transactions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_voided: !currentlyVoided }),
      });
      if (res.ok) {
        // refresh handled by parent re-fetch
      }
    } catch {
      // ignore
    }
  };

    return (
      <div className="bg-white/80 backdrop-blur-sm border border-green-100 rounded-2xl p-4 shadow-sm">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="font-bold text-green-900">Riwayat Transaksi</h3>
          <p className="text-xs text-green-500">Omzet harian</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
              filter === "all"
                ? "bg-green-900 text-white"
                : "bg-white border border-green-200 text-green-700"
            }`}
          >
            Semua
          </button>
          <button
            onClick={() => setFilter("today")}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
              filter === "today"
                ? "bg-green-900 text-white"
                : "bg-white border border-green-200 text-green-700"
            }`}
          >
            Hari Ini
          </button>
          <button
            onClick={() => setFilter("voided")}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
              filter === "voided"
                ? "bg-red-900 text-white"
                : "bg-white border border-red-200 text-red-700"
            }`}
          >
            Dibatalkan
          </button>
        </div>
      </div>

      <div className="bg-green-50 rounded-xl p-3 mb-4 border border-green-100">
        <div className="flex justify-between text-sm">
          <span className="text-green-600">Total Omzet</span>
          <span className="font-bold text-green-900">{formatRupiah(dailyTotal)}</span>
        </div>
        <div className="flex justify-between text-xs text-green-500 mt-1">
          <span>{filtered.length} transaksi</span>
          <span>{today}</span>
        </div>
      </div>

      <div className="max-h-64 overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <div className="text-center py-6 text-green-400 text-sm">
            Belum ada transaksi
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((tx) => (
              <div
                key={tx.id}
                className={`flex justify-between items-start p-2 border rounded-lg ${
                  tx.is_voided
                    ? "border-red-100 bg-red-50"
                    : "border-green-50 bg-white/50"
                }`}
              >
                <div className="flex-1">
                  <div className="flex justify-between text-sm font-medium text-green-800 mb-1">
                    <span>#{tx.id.slice(-6)}</span>
                    <span className="text-xs text-green-500">
                      {new Date(tx.createdAt).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    {tx.is_voided && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-bold">
                        DIBATALKAN
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-green-600 mb-1">
                    {tx.orderMode} • {tx.paymentMethod}
                  </div>
                  <div className="flex gap-1 overflow-x-auto pb-1">
                    {tx.items.slice(0, 3).map((item) => (
                      <span
                        key={item.id}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-green-100 text-green-700 whitespace-nowrap"
                      >
                        {item.name}
                        {item.toppingNames?.length ? ` (${item.toppingNames.join(",")})` : ""}
                      </span>
                    ))}
                    {tx.items.length > 3 && (
                      <span className="text-[10px] text-green-400">
                        +{tx.items.length - 3} lainnya
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right flex flex-col gap-1">
                  <div className="text-sm font-bold text-green-900">
                    {formatRupiah(tx.subtotal)}
                  </div>
                  {!tx.is_voided && (
                    <button
                      onClick={() => handleVoid(tx.id, false)}
                      className="text-[10px] px-2 py-0.5 rounded bg-red-600 text-white hover:bg-red-700"
                    >
                      Batalkan
                    </button>
                  )}
                  {tx.is_voided && (
                    <button
                      onClick={() => handleVoid(tx.id, true)}
                      className="text-[10px] px-2 py-0.5 rounded bg-green-600 text-white hover:bg-green-700"
                    >
                      Kembalikan
                    </button>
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
