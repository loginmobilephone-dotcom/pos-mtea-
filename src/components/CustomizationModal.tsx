"use client";

import { useEffect, useMemo, useState } from "react";
import { PROMOS, normalizePromo, type PromoId } from "@/lib/promo";
import {
  MenuItem,
  SUGAR_OPTIONS,
  ICE_OPTIONS,
  TOPPING_PRICE,
  TOPPINGS,
  formatRupiah,
} from "@/data/menu";
import Modal from "./ui/Modal";

interface CustomizationModalProps {
  item: MenuItem;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (cartItem: Omit<CartItemType, "id" | "total">) => void;
  toppings?: Array<{ id: string; name: string; price: number }>;
  menuItems?: MenuItem[];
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
  promoType?: import("@/lib/promo").PromoId;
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
  menuItems = [],
}: CustomizationModalProps) {
  const [size, setSize] = useState<"R" | "L">("R");
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [sugar, setSugar] = useState<string>("Normal");
  const [ice, setIce] = useState<string>("Normal");
  const [notes, setNotes] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [promoType, setPromoType] = useState<PromoId>(
    normalizePromo(item.promoType)
  );
  const [freeItemId, setFreeItemId] = useState<string>(item.id);

  useEffect(() => {
    setPromoType(normalizePromo(item.promoType));
    setFreeItemId(item.id);
    setQuantity(1);
    setSize("R");
    setSelectedToppings([]);
    setSugar("Normal");
    setIce("Normal");
    setNotes("");
  }, [item]);

  const availableToppings = toppings.length > 0 ? toppings : TOPPINGS_FALLBACK;

  const basePrice = size === "L" ? item.priceL : item.priceR;

  const toppingUnit = useMemo(
    () =>
      selectedToppings.reduce((sum, tid) => {
        const t = availableToppings.find((x) => x.id === tid);
        return sum + (t ? t.price : TOPPING_PRICE);
      }, 0),
    [selectedToppings, availableToppings]
  );

  const itemTotal = (basePrice + toppingUnit) * quantity;

  const toggleTopping = (id: string) => {
    setSelectedToppings((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    onConfirm({
      menuItemId: item.id,
      name: item.name,
      category: item.category,
      size,
      basePrice,
      toppings: selectedToppings,
      toppingPrice: toppingUnit,
      quantity,
      promoType,
      toppingNames: selectedToppings.map((t) => {
        const found = availableToppings.find((tp) => tp.id === t);
        return found ? found.name : t;
      }),
      ...(sugar && { sugar }),
      ...(ice && { ice }),
      ...(notes && { notes }),
    });

    // For buy-N-get-1 promos, add the chosen free item as a separate line.
    if (promoType === "bogo" || promoType === "b2g1") {
      const freeMenu = menuItems.find((m) => m.id === freeItemId) || item;
      onConfirm({
        menuItemId: freeMenu.id,
        name: freeMenu.name + " (Gratis)",
        category: freeMenu.category,
        size,
        basePrice: 0,
        toppings: [],
        toppingPrice: 0,
        quantity: 1,
        promoType: "none",
        toppingNames: [],
      });
    }

    onClose();
  };

  const sizeCard = (value: "R" | "L", label: string, price: number) => {
    const active = size === value;
    return (
      <button
        onClick={() => setSize(value)}
        className={`flex flex-1 items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
          active
            ? "border-green-900 bg-green-900 text-white shadow-sm shadow-green-900/20"
            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
        }`}
      >
        <span className="text-sm font-semibold">{label}</span>
        <span
          className={`text-xs font-medium ${
            active ? "text-green-100" : "text-slate-400"
          }`}
        >
          {formatRupiah(price)}
        </span>
      </button>
    );
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={item.name}
      subtitle={item.category}
      size="md"
      footer={
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="text-[11px] text-slate-500">Subtotal</p>
            <p className="text-lg font-bold text-green-900">
              {formatRupiah(itemTotal)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            onClick={handleConfirm}
            className="rounded-xl bg-green-900 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-green-900/20 transition hover:bg-green-800"
          >
            Tambah
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Ukuran
          </label>
          <div className="flex gap-2">
            {sizeCard("R", "Regular", item.priceR)}
            {sizeCard("L", "Large", item.priceL)}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Topping
            </label>
            <span className="text-[11px] text-slate-400">
              +{formatRupiah(TOPPING_PRICE)} / topping
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {availableToppings.map((t) => {
              const active = selectedToppings.includes(t.id);
              return (
                <button
                  key={t.id}
                  onClick={() => toggleTopping(t.id)}
                  className={`flex flex-col items-start gap-0.5 rounded-lg border px-2.5 py-2 text-left transition ${
                    active
                      ? "border-green-900 bg-green-900 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-xs font-medium leading-tight">
                    {t.name}
                  </span>
                  <span
                    className={`text-[10px] ${
                      active ? "text-green-200" : "text-slate-400"
                    }`}
                  >
                    {formatRupiah(t.price)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Promo
          </label>
          <select
            value={promoType}
            onChange={(e) => setPromoType(normalizePromo(e.target.value))}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
          >
            {PROMOS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {(promoType === "bogo" || promoType === "b2g1") && (
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Item Gratis
            </label>
            <select
              value={freeItemId}
              onChange={(e) => setFreeItemId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
            >
              {menuItems.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Gula
            </label>
            <select
              value={sugar}
              onChange={(e) => setSugar(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
            >
              {SUGAR_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Es
            </label>
            <select
              value={ice}
              onChange={(e) => setIce(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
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
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Catatan
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: less ice, extra bubble..."
            rows={2}
            className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
          />
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Kuantitas
          </label>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-base font-bold text-slate-600 transition hover:bg-slate-50"
            >
              −
            </button>
            <span className="w-8 text-center text-base font-semibold text-slate-900">
              {quantity}
            </span>
            <button
              onClick={() => setQuantity((q) => q + 1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-base font-bold text-slate-600 transition hover:bg-slate-50"
            >
              +
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}