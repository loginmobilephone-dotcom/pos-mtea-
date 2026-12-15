"use client";

import Image from "next/image";
import { MenuItem, formatRupiah } from "@/data/menu";
import { getPromoShort, normalizePromo } from "@/lib/promo";
import { isLowStock, isOutOfStock } from "@/lib/stock";

interface MenuCardProps {
  item: MenuItem;
  onAdd: (item: MenuItem) => void;
}

export default function MenuCard({ item, onAdd }: MenuCardProps) {
  const out = isOutOfStock(item.stock);
  const low = isLowStock(item.stock, item.lowStockThreshold);

  return (
    <button
      onClick={() => onAdd(item)}
      disabled={out}
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-white text-left shadow-sm transition duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-700/40 ${
        out
          ? "cursor-not-allowed border-slate-200 opacity-60"
          : "border-slate-200/80 hover:-translate-y-0.5 hover:border-green-700/30 hover:shadow-lg hover:shadow-green-900/5"
      }`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-green-50 to-emerald-50">
        {item.image ? (
          <Image
            src={item.image}
            alt={item.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            unoptimized
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-4xl font-black text-green-900/10">M</span>
          </div>
        )}
        <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-green-900 shadow-sm backdrop-blur">
          {item.category}
        </span>
        {normalizePromo(item.promoType) !== "none" && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
            Promo {getPromoShort(normalizePromo(item.promoType))}
          </span>
        )}
        {(out || low) && (
          <span
            className={`absolute bottom-2.5 left-2.5 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow-sm ${
              out ? "bg-red-600" : "bg-amber-500"
            }`}
          >
            {out ? "Habis" : `Sisa ${item.stock}`}
          </span>
        )}
        <span className="absolute bottom-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-green-900 text-white shadow-md transition group-hover:scale-110">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </span>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900">
          {item.name}
        </h3>
        <div className="mt-auto flex items-end justify-between pt-2.5">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-bold text-green-900">
              {formatRupiah(item.priceR)}
            </span>
            <span className="text-[11px] text-slate-400">
              Large {formatRupiah(item.priceL)}
            </span>
          </div>
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
            R / L
          </span>
        </div>
      </div>
    </button>
  );
}