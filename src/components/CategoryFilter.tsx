"use client";

import { useState, useMemo } from "react";
import { CATEGORIES, MenuItem } from "@/data/menu";
import MenuCard from "./MenuCard";
import EmptyState from "./ui/EmptyState";

interface CategoryFilterProps {
  items: MenuItem[];
  onAdd: (item: MenuItem) => void;
}

export default function CategoryFilter({ items, onAdd }: CategoryFilterProps) {
  const [active, setActive] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of items) {
      map[item.category] = (map[item.category] || 0) + 1;
    }
    return map;
  }, [items]);

  const availableCategories = useMemo(() => {
    const found = [...new Set(items.map((i) => i.category))];
    return CATEGORIES.filter((cat) => found.includes(cat));
  }, [items]);

  const filtered = useMemo(() => {
    if (!active) return items;
    return items.filter((i) => i.category === active);
  }, [items, active]);

  const chip = (label: string, value: string | null, count: number) => {
    const isActive = active === value;
    return (
      <button
        key={label}
        onClick={() => setActive(value)}
        className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
          isActive
            ? "bg-green-900 text-white shadow-sm shadow-green-900/20"
            : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 hover:text-slate-900"
        }`}
      >
        {label}
        <span
          className={`rounded-full px-1.5 text-[10px] font-bold ${
            isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
          }`}
        >
          {count}
        </span>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="scrollbar-hide -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {chip("Semua", null, items.length)}
        {availableCategories.map((cat) => chip(cat, cat, counts[cat] || 0))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white/60">
          <EmptyState
            icon="🔍"
            title="Menu tidak ditemukan"
            description="Coba kata kunci lain atau pilih kategori yang berbeda."
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <MenuCard key={item.id} item={item} onAdd={onAdd} />
          ))}
        </div>
      )}
    </div>
  );
}