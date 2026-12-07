"use client";

import { useState, useMemo } from "react";
import { CATEGORIES, MenuItem } from "@/data/menu";
import MenuCard from "./MenuCard";

interface CategoryFilterProps {
  items: MenuItem[];
  onAdd: (item: MenuItem) => void;
}

export default function CategoryFilter({ items, onAdd }: CategoryFilterProps) {
  const [active, setActive] = useState<string | null>(null);

  const availableCategories = useMemo(() => {
    const found = [...new Set(items.map((i) => i.category))];
    return CATEGORIES.filter((cat) => found.includes(cat));
  }, [items]);

  const filtered = useMemo(() => {
    if (!active) return items;
    return items.filter((i) => i.category === active);
  }, [items, active]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        <button
          onClick={() => setActive(null)}
          className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition ${
            active === null
              ? "bg-green-900 text-white"
              : "bg-white border border-green-200 text-green-700 hover:bg-green-50"
          }`}
        >
          Semua
        </button>
        {availableCategories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActive(cat)}
            className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition ${
              active === cat
                ? "bg-green-900 text-white"
                : "bg-white border border-green-200 text-green-700 hover:bg-green-50"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => (
          <MenuCard key={item.id} item={item} onAdd={onAdd} />
        ))}
      </div>
    </div>
  );
}
