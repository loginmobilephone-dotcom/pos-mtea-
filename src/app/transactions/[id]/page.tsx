"use client";

import { useEffect, useState } from "react";
import { formatRupiah } from "@/data/menu";
import Link from "next/link";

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

  if (loading) return <div className="p-6">Memuat detail...</div>;
  if (error) return <div className="p-6 text-red-500">{error}</div>;
  if (!tx) return <div className="p-6">Data tidak tersedia</div>;

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <Link
          href="/pos"
          className="text-green-600 hover:text-green-800 text-sm font-medium"
        >
          ← Kembali ke POS
        </Link>
        <div>
          {tx.is_voided ? (
            <span className="text-[10px] px-2 py-0.5 rounded bg-red-100 text-red-700 font-bold">
              DIBATALKAN
            </span>
          ) : null}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-green-100 p-6 shadow-sm">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h1 className="text-2xl font-bold text-green-900">
              #{tx.id.slice(-8)}
            </h1>
            <p className="text-sm text-green-500">
              {new Date(tx.createdAt).toLocaleString("id-ID")} •
              Kasir: {tx.cashierName || "-"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="bg-green-50 p-4 rounded-lg">
            <p className="text-xs text-green-500">Mode Pemesanan</p>
            <p className="font-medium">{tx.orderMode}</p>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <p className="text-xs text-green-500">Metode Pembayaran</p>
            <p className="font-medium">{tx.paymentMethod}</p>
          </div>
        </div>

        <div className="mb-6">
          <h2 className="text-lg font-bold text-green-900 mb-3">Item</h2>
          <table className="w-full border-collapse border border-green-100">
            <thead>
              <tr className="bg-green-50 border-b border-green-100">
                <th className="px-4 py-2 text-left text-xs font-bold text-green-600">
                  Item
                </th>
                <th className="px-4 py-2 text-right text-xs font-bold text-green-600">
                  Qty
                </th>
                <th className="px-4 py-2 text-right text-xs font-bold text-green-600">
                  Harga Satuan
                </th>
                <th className="px-4 py-2 text-right text-xs font-bold text-green-600">
                  Topping
                </th>
                <th className="px-4 py-2 text-right text-xs font-bold text-green-600">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {tx.items.map((item: CartItemType) => (
                <tr key={item.id} className="border-b border-green-50 last:border-0">
                  <td className="px-4 py-2">
                    <>
                      <span className="font-medium">{item.name}</span>
                      <br />
                      <span className="text-xs text-green-500">
                        Ukuran: {item.size}
                      </span>
                      {item.sugar && (
                        <>
                          <br />
                          <span className="text-xs text-green-500">
                            Gula: {item.sugar}
                          </span>
                        </>
                      )}
                      {item.ice && (
                        <>
                          <br />
                          <span className="text-xs text-green-500">
                            Es: {item.ice}
                          </span>
                        </>
                      )}
                      {item.notes && (
                        <>
                          <br />
                          <span className="text-xs text-green-500">
                            Catatan: {item.notes}
                          </span>
                        </>
                      )}
                    </>
                  </td>
                  <td className="px-4 py-2 text-right">{item.quantity}</td>
                  <td className="px-4 py-2 text-right">
                    {formatRupiah(item.basePrice)}
                  </td>
                  <td className="px-4 py-2 text-right">
                    {item.toppingNames?.length
                      ? item.toppingNames.join(", ")
                      : "-"}
                  </td>
                  <td className="px-4 py-2 text-right font-medium">
                    {formatRupiah(item.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-green-100 pt-6">
          <table className="w-full border-collapse text-right">
            <tr className="mb-2">
              <td className="px-4 py-1 text-green-600 text-sm">
                Subtotal:
              </td>
              <td className="px-4 py-1 font-medium">{formatRupiah(tx.subtotal)}</td>
            </tr>
            <tr className="mb-2">
              <td className="px-4 py-1 text-green-600 text-sm">
                PPN 11%:
              </td>
              <td className="px-4 py-1 font-medium">{formatRupiah(tx.ppnAmount)}</td>
            </tr>
            <tr className="mb-2">
              <td className="px-4 py-1 text-green-600 text-sm">
                Net (Sebelum Pajak):
              </td>
              <td className="px-4 py-1 font-medium">{formatRupiah(tx.netAmount)}</td>
            </tr>
            <tr className="mb-4 border-t border-green-100 pt-2">
              <td className="px-4 py-1 text-xl font-bold text-green-900">
                Total Bayar:
              </td>
              <td className="px-4 py-1 text-xl font-bold text-green-900">
                {formatRupiah(tx.grandTotal)}
              </td>
            </tr>
            {tx.paymentMethod === "Tunai" && (
              <>
                <tr className="mb-2">
                  <td className="px-4 py-1 text-green-600 text-sm">
                    Tunai:
                  </td>
                  <td className="px-4 py-1 font-medium">
                    {formatRupiah(tx.cashAmount)}
                  </td>
                </tr>
                <tr className="mb-2">
                  <td className="px-4 py-1 text-green-600 text-sm">
                    Kembalian:
                  </td>
                  <td className="px-4 py-1 font-medium">
                    {formatRupiah(tx.change)}
                  </td>
                </tr>
              </>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}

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
};
