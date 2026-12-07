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
}: CartPanelProps) {
  const handleQtyChange = useCallback(
    (id: string, delta: number) => {
      onQtyChange(id, delta);
    },
    [onQtyChange]
  );

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mb-3 text-green-300">
          M
        </div>
        <p className="text-green-500 text-sm font-medium">Keranjang kosong</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto pr-2">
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
      <div className="p-4 border-t border-green-100 bg-white/50 backdrop-blur">
        <div className="flex justify-between mb-1 text-xs text-green-600">
          <span>Subtotal</span>
          <span className="font-medium">{formatRupiah(subtotal)}</span>
        </div>
        <div className="flex justify-between mb-1 text-xs text-green-600">
          <span>PPN 11%</span>
          <span className="font-medium">{formatRupiah(ppnAmount)}</span>
        </div>
        <div className="flex justify-between mb-1 text-xs text-green-600">
          <span>Net (Sebelum Pajak)</span>
          <span className="font-medium">{formatRupiah(netAmount)}</span>
        </div>
        <div className="flex justify-between pt-2 border-t border-green-100">
          <span className="font-bold text-green-900">Total Bayar</span>
          <span className="font-bold text-green-900">{formatRupiah(grandTotal)}</span>
        </div>
      </div>
    </div>
  );
}
