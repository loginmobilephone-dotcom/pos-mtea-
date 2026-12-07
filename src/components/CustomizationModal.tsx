"use client";

import { useState } from "react";
import {
  MenuItem,
  SUGAR_OPTIONS,
  ICE_OPTIONS,
  TOPPING_PRICE,
  TOPPINGS,
  formatRupiah,
} from "@/data/menu";

interface CustomizationModalProps {
  item: MenuItem;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (cartItem: Omit<CartItemType, "id" | "total">) => void;
  toppings?: Array<{ id: string; name: string; price: number }>;
}

type CartItemType = {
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
  toppingNames?: string[];
};

const TOPPINGS_FALLBACK = TOPPINGS.map((t) => ({
  id: t.id,
  name: t.name,
  price: TOPPING_PRICE,
}));

export default function CustomizationModal({
  item,
  isOpen,
  onClose,
  onConfirm,
  toppings = [],
}: CustomizationModalProps) {
  const [size, setSize] = useState<"R" | "L">("R");
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [sugar, setSugar] = useState<string>("Normal");
  const [ice, setIce] = useState<string>("Normal");
  const [notes, setNotes] = useState("");
  const [quantity, setQuantity] = useState(1);

  const availableToppings = toppings.length > 0 ? toppings : TOPPINGS_FALLBACK;

  const basePrice = size === "L" ? item.priceL : item.priceR;
  const toppingPrice =
    selectedToppings.reduce((sum, tid) => {
      const t = availableToppings.find((x) => x.id === tid);
      return sum + (t ? t.price : TOPPING_PRICE);
    }, 0) * quantity;
  const itemTotal = (basePrice + toppingPrice) * quantity;

  const toggleTopping = (id: string) => {
    setSelectedToppings((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
    >
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full max-w-md rounded-2xl shadow-xl p-6 max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-green-900">{item.name}</h2>
          <button onClick={onClose} className="text-green-400 hover:text-green-600">
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4">
          <div>
            <label className="block text-sm font-medium text-green-700 mb-1">
              Ukuran
            </label>
            <div className="flex gap-2">
              <button
                onClick={() => setSize("R")}
                className={`px-4 py-2 rounded-lg border text-sm font-medium ${
                  size === "R"
                    ? "bg-green-900 border-green-900 text-white"
                    : "bg-white border-green-200 text-green-700"
                }`}
              >
                Regular - {formatRupiah(item.priceR)}
              </button>
              <button
                onClick={() => setSize("L")}
                className={`px-4 py-2 rounded-lg border text-sm font-medium ${
                  size === "L"
                    ? "bg-green-900 border-green-900 text-white"
                    : "bg-white border-green-200 text-green-700"
                }`}
              >
                Large - {formatRupiah(item.priceL)}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-green-700 mb-1">
              Topping (+{formatRupiah(TOPPING_PRICE)} setiap)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {availableToppings.map((t) => {
                const active = selectedToppings.includes(t.id);
                return (
                  <button
                    key={t.id}
                    onClick={() => toggleTopping(t.id)}
                    className={`flex flex-col items-center gap-1 px-2 py-2 rounded-lg border text-xs font-medium ${
                      active
                        ? "bg-green-900 border-green-900 text-white"
                        : "bg-white border-green-200 text-green-700 hover:bg-green-50"
                    }`}
                  >
                    <span className="text-[10px]">{t.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-green-700 mb-1">
                Gula
              </label>
              <select
                value={sugar}
                onChange={(e) => setSugar(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-green-200 bg-white text-sm text-green-700 focus:ring-2 focus:ring-green-500 outline-none"
              >
                {SUGAR_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-green-700 mb-1">
                Es
              </label>
              <select
                value={ice}
                onChange={(e) => setIce(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-green-200 bg-white text-sm text-green-700 focus:ring-2 focus:ring-green-500 outline-none"
              >
                {ICE_OPTIONS.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-green-700 mb-1">
              Catatan Pesanan
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Less ice, extra buble..."
              rows={2}
              className="w-full px-3 py-2 rounded-lg border border-green-200 bg-white text-sm text-green-700 focus:ring-2 focus:ring-green-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-green-700 mb-1">
              Kuantitas
            </label>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-8 h-8 rounded-lg border border-green-200 bg-white text-green-700 text-sm font-bold hover:bg-green-50"
              >
                −
              </button>
              <span className="w-8 text-center font-medium">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => q + 1)}
                className="w-8 h-8 rounded-lg border border-green-200 bg-white text-green-700 text-sm font-bold hover:bg-green-50"
              >
                +
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-green-50 bg-green-50 p-3 rounded-lg">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-green-600">Subtotal</span>
              <span className="font-bold text-green-900">{formatRupiah(itemTotal)}</span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-green-200 bg-white text-green-700 font-medium hover:bg-green-50"
          >
            Batal
          </button>
          <button
            onClick={() => {
              onConfirm({
                menuItemId: item.id,
                name: item.name,
                category: item.category,
                size,
                basePrice,
                toppings: selectedToppings,
                toppingPrice,
                quantity,
                toppingNames: selectedToppings.map((t) => {
                  const found = toppings.find((tp) => tp.id === t);
                  return found ? found.name : t;
                }),
                ...(sugar && { sugar }),
                ...(ice && { ice }),
                ...(notes && { notes }),
              });
              onClose();
            }}
            className="flex-1 py-3 rounded-xl bg-green-900 text-white font-medium hover:bg-green-800"
          >
            Tambahkan ke Keranjang
          </button>
        </div>
      </div>
    </div>
  );
}
