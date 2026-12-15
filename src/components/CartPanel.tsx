"use client";

import { useCallback } from "react";
import { formatRupiah } from "@/data/menu";
import CartItem from "./CartItem";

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

interface CartPanelProps {
  items: CartItemType[];
  onRemove: (id: string) => void;
  onQtyChange: (id: string, delta: number) => void;
  subtotal: number;
  ppnAmount: number;
  netAmount: number;
  grandTotal: number;
  toppingMap?: Record<string, string>;
  discount: number;
}

export default function CartPanel({
  items,
  onRemove,
  onQtyChange,
  subtotal,
  ppnAmount,
  netAmount,
  grandTotal,
  toppingMap,
  discount,
}: CartPanelProps) {
  const handleQtyChange = useCallback(
    (id: string, delta: number) => {
      onQtyChange(id, delta);
    },
    [onQtyChange]
  );

  const totalQty = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <span className="text-lg">🧾</span>
          <h2 className="text-sm font-bold text-slate-900">Pesanan</h2>
        </div>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
          {totalQty} item
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {items.length === 0 ? (
          <div className="flex h-full min-h-[180px] flex-col items-center justify-center px-4 text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-2xl ring-1 ring-slate-100">
              🥤
            </div>
            <p className="text-sm font-semibold text-slate-700">
              Keranjang masih kosong
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Pilih menu untuk mulai transaksi.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => (
              <CartItem
                key={item.id}
                item={item}
                onRemove={onRemove}
                onQtyChange={handleQtyChange}
                toppingMap={toppingMap}
              />
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-slate-100 bg-slate-50/60 p-4">
        <div className="space-y-1.5 text-xs text-slate-500">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="font-medium text-slate-700">
              {formatRupiah(subtotal)}
            </span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Diskon promo menu</span>
              <span className="font-medium">-{formatRupiah(discount)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span>PPN 11% (termasuk)</span>
            <span className="font-medium text-slate-700">
              {formatRupiah(ppnAmount)}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Net (sebelum pajak)</span>
            <span className="font-medium text-slate-700">
              {formatRupiah(netAmount)}
            </span>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-dashed border-slate-200 pt-3">
          <span className="text-sm font-semibold text-slate-900">
            Total Bayar
          </span>
          <span className="text-xl font-bold tracking-tight text-green-900">
            {formatRupiah(grandTotal)}
          </span>
        </div>
      </div>
    </div>
  );
}