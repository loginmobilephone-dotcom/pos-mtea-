"use client";

import { formatRupiah } from "@/data/menu";
import { getPromoShort, normalizePromo } from "@/lib/promo";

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
  toppingNames?: string[];
  promoType?: import("@/lib/promo").PromoId;
};

export default function CartItem({
  item,
  onRemove,
  onQtyChange,
  toppingMap,
}: CartItemProps) {
  const toppingNames = (item.toppingNames?.length
    ? item.toppingNames
    : item.toppings.map((t) => toppingMap?.[t] || t)
  ).filter(Boolean);

  const meta: string[] = [];
  if (item.sugar) meta.push(`Gula: ${item.sugar}`);
  if (item.ice) meta.push(`Es: ${item.ice}`);

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-green-900/8 text-[10px] font-bold text-green-900">
            {item.size}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {item.name}
            </p>
            {toppingNames.length > 0 && (
              <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                + {toppingNames.join(", ")}
              </p>
            )}
            {meta.length > 0 && (
              <p className="mt-0.5 text-[11px] text-slate-400">
                {meta.join(" · ")}
              </p>
            )}
            {item.notes && (
              <p className="mt-0.5 line-clamp-1 text-[11px] italic text-slate-400">
                “{item.notes}”
              </p>
            )}
            {normalizePromo(item.promoType) !== "none" && (
              <span className="mt-1 inline-flex w-fit rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-inset ring-amber-600/20">
                Promo {getPromoShort(normalizePromo(item.promoType))}
              </span>
            )}
          </div>
        </div>
        <button
          onClick={() => onRemove(item.id)}
          aria-label="Hapus item"
          className="shrink-0 rounded-md p-1 text-slate-300 transition hover:bg-red-50 hover:text-red-500"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
          </svg>
        </button>
      </div>

      <div className="mt-2.5 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onQtyChange(item.id, -1)}
            disabled={item.quantity <= 1}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            −
          </button>
          <span className="w-6 text-center text-sm font-semibold text-slate-800">
            {item.quantity}
          </span>
          <button
            onClick={() => onQtyChange(item.id, 1)}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-bold text-slate-600 transition hover:bg-slate-50"
          >
            +
          </button>
        </div>
        <span className="text-sm font-bold text-green-900">
          {formatRupiah(item.total)}
        </span>
      </div>
    </div>
  );
}