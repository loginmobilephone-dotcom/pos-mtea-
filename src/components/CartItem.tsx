"use client";

import { formatRupiah } from "@/data/menu";

interface CartItemProps {
  item: CartItemType;
  onRemove: (id: string) => void;
  onQtyChange: (id: string, delta: number) => void;
  toppingMap?: Record<string, string>;
}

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

export default function CartItem({
  item,
  onRemove,
  onQtyChange,
  toppingMap,
}: CartItemProps) {
  const toppingNames = item.toppings
    .map((t) => toppingMap?.[t] || t)
    .filter(Boolean);

  return (
    <div className="bg-white/80 backdrop-blur-sm border border-green-100 rounded-xl p-3 mb-3 shadow-sm">
      <div className="flex justify-between items-start mb-1">
        <span className="font-semibold text-green-900">{item.name}</span>
        <button
          onClick={() => onRemove(item.id)}
          className="text-green-500 hover:text-green-700 text-xs font-medium"
        >
          Hapus
        </button>
      </div>
      <div className="text-xs text-green-600 mb-1">
        {item.size === "L" ? "Large" : "Regular"} &bull;
        {toppingNames.length > 0 ? `Topping: ${toppingNames.join(", ")}` : "Tanpa topping"}
      </div>
      {item.sugar && (
        <div className="text-xs text-green-600 mb-1">Gula: {item.sugar}</div>
      )}
      {item.ice && (
        <div className="text-xs text-green-600 mb-1">Es: {item.ice}</div>
      )}
      {item.notes && (
        <div className="text-xs text-green-600 mb-1">Catatan: {item.notes}</div>
      )}
      <div className="flex items-center justify-between pt-2 border-t border-green-50">
        <div className="flex items-center gap-2">
          <button
            onClick={() => onQtyChange(item.id, -1)}
            disabled={item.quantity <= 1}
            className="w-8 h-8 rounded-lg border border-green-200 bg-white text-green-700 text-sm font-bold hover:bg-green-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            −
          </button>
          <span className="w-6 text-center font-medium">{item.quantity}</span>
          <button
            onClick={() => onQtyChange(item.id, 1)}
            className="w-8 h-8 rounded-lg border border-green-200 bg-white text-green-700 text-sm font-bold hover:bg-green-50"
          >
            +
          </button>
        </div>
        <span className="font-bold text-green-900">{formatRupiah(item.total)}</span>
      </div>
    </div>
  );
}
