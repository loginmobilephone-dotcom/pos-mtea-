"use client";

import Image from "next/image";
import { MenuItem, formatRupiah } from "@/data/menu";

interface MenuCardProps {
  item: MenuItem;
  onAdd: (item: MenuItem) => void;
}

export default function MenuCard({ item, onAdd }: MenuCardProps) {
  return (
    <div
      onClick={() => onAdd(item)}
      className="group bg-white rounded-2xl border border-green-100 p-4 shadow-sm hover:shadow-md hover:border-green-300 transition cursor-pointer"
    >
      <div className="h-24 rounded-xl bg-green-50 flex items-center justify-center mb-3 overflow-hidden relative">
        {item.image ? (
          <Image
            src={item.image}
            alt={item.name}
            className="w-full h-full object-cover"
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            unoptimized
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-green-200 font-bold text-4xl">
            M
          </div>
        )}
      </div>
      <h3 className="font-bold text-green-900 text-sm leading-tight">{item.name}</h3>
      <div className="mt-2 flex justify-between items-end">
        <span className="text-xs text-green-500 uppercase tracking-wider font-semibold">
          {item.category}
        </span>
        <div className="text-right">
          <div className="text-sm font-medium text-green-700">R {formatRupiah(item.priceR).replace("Rp", "")}</div>
          <div className="text-xs text-green-400">L {formatRupiah(item.priceL).replace("Rp", "")}</div>
        </div>
      </div>
    </div>
  );
}
