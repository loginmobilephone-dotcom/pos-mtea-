"use client";

import { useEffect, useState } from "react";
import { formatRupiah } from "@/data/menu";
import Link from "next/link";
import Loader from "@/components/ui/Loader";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";

type CartItemType = {
  id: string;
  name: string;
  size: "R" | "L";
  basePrice: number;
  quantity: number;
  toppingNames?: string[];
  sugar?: string;
  ice?: string;
  notes?: string;
  total: number;
};

type TransactionDetail = {
  id: string;
  items: CartItemType[];
  subtotal: number;
  ppnAmount: number;
  netAmount: number;
  grandTotal: number;
  orderMode: string;
  paymentMethod: string;
  cashAmount: number;
  change: number;
  createdAt: string;
  is_voided: number;
  cashierName: string;
  customerName?: string;
  customerPhone?: string;
};

export default function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [tx, setTx] = useState<TransactionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { id } = await params;
      try {
        const res = await fetch(`/api/transactions/${id}`);
        if (!res.ok) {
          setError("Transaksi tidak ditemukan");
          setLoading(false);
          return;
        }
        const data = await res.json();
        if (!cancelled) setTx(data);
      } catch {
        if (!cancelled) setError("Gagal memuat detail transaksi");
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [params]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <Loader label="Memuat detail transaksi..." />
      </div>
    );
  }
  if (error) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <EmptyState
          icon="🔎"
          title="Transaksi tidak ditemukan"
          description={error}
          action={
            <Link
              href="/pos"
              className="rounded-xl bg-green-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800"
            >
              Kembali ke Kasir
            </Link>
          }
        />
      </div>
    );
  }
  if (!tx) return null;

  return (
    <div className="mx-auto max-w-2xl animate-fade-in">
      <div className="mb-5 flex items-center justify-between">
        <Link
          href="/pos"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-800"
        >
          <span aria-hidden>←</span> Kembali ke Kasir
        </Link>
        {tx.is_voided ? (
          <Badge variant="red">DIBATALKAN</Badge>
        ) : (
          <Badge variant="green">SELESAI</Badge>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Transaksi #{tx.id.slice(-8)}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {new Date(tx.createdAt).toLocaleString("id-ID")} · Kasir:{" "}
            {tx.cashierName || "—"}
          </p>
          {(tx.customerName || tx.customerPhone) && (
            <p className="mt-0.5 text-sm text-slate-500">
              👤 {tx.customerName || "-"}
              {tx.customerPhone ? ` · ${tx.customerPhone}` : ""}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 px-5 py-4">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
              Mode
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-800">
              {tx.orderMode}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
              Pembayaran
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-800">
              {tx.paymentMethod}
            </p>
          </div>
        </div>

        <div className="px-5">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Item
          </h2>
          <ul className="divide-y divide-slate-50">
            {tx.items.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.name}{" "}
                    <span className="text-xs font-normal text-slate-400">
                      ({item.size})
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {item.quantity} × {formatRupiah(item.basePrice)}
                    {item.toppingNames?.length
                      ? ` · +${item.toppingNames.join(", ")}`
                      : ""}
                  </p>
                  {(item.sugar || item.ice || item.notes) && (
                    <p className="text-[11px] text-slate-400">
                      {[
                        item.sugar ? `Gula: ${item.sugar}` : "",
                        item.ice ? `Es: ${item.ice}` : "",
                        item.notes ? `Catatan: ${item.notes}` : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                </div>
                <span className="shrink-0 text-sm font-semibold text-slate-900">
                  {formatRupiah(item.total)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-4">
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span>{formatRupiah(tx.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>PPN 11% (termasuk)</span>
              <span>{formatRupiah(tx.ppnAmount)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Net (sebelum pajak)</span>
              <span>{formatRupiah(tx.netAmount)}</span>
            </div>
            <div className="mt-1 flex justify-between border-t border-dashed border-slate-200 pt-2 font-bold text-slate-900">
              <span>Total Bayar</span>
              <span>{formatRupiah(tx.grandTotal)}</span>
            </div>
            {tx.paymentMethod === "Tunai" && (
              <>
                <div className="flex justify-between pt-1 text-slate-500">
                  <span>Tunai</span>
                  <span>{formatRupiah(tx.cashAmount)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Kembalian</span>
                  <span>{formatRupiah(tx.change)}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}