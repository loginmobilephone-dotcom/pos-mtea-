"use client";

import { useState, useEffect, useCallback } from "react";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Loader from "@/components/ui/Loader";
import EmptyState from "@/components/ui/EmptyState";
import Badge from "@/components/ui/Badge";
import { formatRupiah } from "@/data/menu";
import { PROMOS, normalizePromo } from "@/lib/promo";
import { isLowStock, isOutOfStock } from "@/lib/stock";

type MenuItem = {
  id: string;
  store_id: string;
  category_id: string;
  category_name: string;
  name: string;
  price_r: number;
  price_l: number;
  image_url: string | null;
  promo_type?: string;
  stock?: number | null;
  low_stock_threshold?: number;
  is_active: number;
  created_at: string;
};

type Category = { id: string; name: string };

export default function MenuPage() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [name, setName] = useState("");
  const [priceR, setPriceR] = useState("");
  const [priceL, setPriceL] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [promoType, setPromoType] = useState<string>("none");
  const [stock, setStock] = useState("");
  const [lowStockThreshold, setLowStockThreshold] = useState("5");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    const [itemsRes, catsRes] = await Promise.all([
      fetch("/api/menu?includeInactive=1"),
      fetch("/api/categories"),
    ]);
    if (itemsRes.ok) setItems(await itemsRes.json());
    if (catsRes.ok) setCategories(await catsRes.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setCategoryId(categories[0]?.id || "");
    setName("");
    setPriceR("");
    setPriceL("");
    setImageUrl("");
    setPromoType("none");
    setStock("");
    setLowStockThreshold("5");
    setFormOpen(true);
  };

  const openEdit = (item: MenuItem) => {
    setEditing(item);
    setCategoryId(item.category_id);
    setName(item.name);
    setPriceR(item.price_r != null ? String(item.price_r) : "");
    setPriceL(item.price_l != null ? String(item.price_l) : "");
    setImageUrl(item.image_url || "");
    setPromoType(normalizePromo(item.promo_type));
    setStock(item.stock === null || item.stock === undefined ? "" : String(item.stock));
    setLowStockThreshold(String(item.low_stock_threshold ?? 5));
    setFormOpen(true);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    const body = JSON.stringify({
      category_id: categoryId,
      name,
      price_r: parseInt(priceR || "0"),
      price_l: parseInt(priceL || "0"),
      image_url: imageUrl,
      promo_type: promoType,
      stock: stock === "" ? null : parseInt(stock || "0"),
      low_stock_threshold: parseInt(lowStockThreshold || "5"),
    });
    try {
      await fetch(editing ? `/api/menu/${editing.id}` : "/api/menu", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      setFormOpen(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus item menu ini?")) return;
    await fetch(`/api/menu/${id}`, { method: "DELETE" });
    await loadData();
  };

  const filtered = items.filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.category_name.toLowerCase().includes(search.toLowerCase())
  );

  const tracked = items.filter(
    (i) => i.stock !== null && i.stock !== undefined
  );
  const outOfStockItems = tracked.filter((i) => isOutOfStock(i.stock));
  const lowStockItems = tracked.filter((i) =>
    isLowStock(i.stock, i.low_stock_threshold)
  );

  return (
    <div className="mx-auto max-w-6xl animate-fade-in">
      <PageHeader
        icon="☕"
        title="Manajemen Menu"
        subtitle="Kelola daftar minuman, harga, dan ketersediaan."
        actions={
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-green-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-green-900/20 transition hover:bg-green-800"
          >
            <span className="text-base leading-none">+</span> Tambah Menu
          </button>
        }
      />

      <div className="mb-4 relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
          🔍
        </span>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari menu atau kategori..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
        />
      </div>

      {(outOfStockItems.length > 0 || lowStockItems.length > 0) && (
        <div className="mb-4 space-y-1 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {outOfStockItems.length > 0 && (
            <p>
              <span className="font-semibold">
                Stok habis ({outOfStockItems.length}):
              </span>{" "}
              {outOfStockItems.map((i) => i.name).join(", ")}
            </p>
          )}
          {lowStockItems.length > 0 && (
            <p>
              <span className="font-semibold">
                Stok tipis ({lowStockItems.length}):
              </span>{" "}
              {lowStockItems.map((i) => `${i.name} (${i.stock})`).join(", ")}
            </p>
          )}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {loading ? (
          <Loader label="Memuat menu..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="☕"
            title="Belum ada menu"
            description="Tambahkan menu pertama untuk mulai berjualan."
            action={
              <button
                onClick={openCreate}
                className="rounded-xl bg-green-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800"
              >
                + Tambah Menu
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 font-semibold">Menu</th>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 text-right font-semibold">Reguler</th>
                  <th className="px-4 py-3 text-right font-semibold">Large</th>
                  <th className="px-4 py-3 font-semibold">Stok</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((item) => (
                  <tr key={item.id} className="transition hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-green-50 to-emerald-50 text-sm font-bold text-green-900/40 ring-1 ring-slate-100">
                          {item.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.image_url}
                              alt={item.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            "M"
                          )}
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <span className="font-semibold text-slate-900">
                            {item.name}
                          </span>
                          {normalizePromo(item.promo_type) !== "none" && (
                            <span className="w-fit rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-inset ring-amber-600/20">
                              {PROMOS.find(
                                (p) => p.id === normalizePromo(item.promo_type)
                              )?.short}{" "}
                              {PROMOS.find(
                                (p) => p.id === normalizePromo(item.promo_type)
                              )?.label}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {item.category_name}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-700">
                      {formatRupiah(item.price_r ?? 0)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-700">
                      {formatRupiah(item.price_l ?? 0)}
                    </td>
                    <td className="px-4 py-3">
                      {item.stock === null || item.stock === undefined ? (
                        <span className="text-xs text-slate-400">Tidak dilacak</span>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-sm font-semibold ${
                              isOutOfStock(item.stock)
                                ? "text-red-600"
                                : isLowStock(item.stock, item.low_stock_threshold)
                                  ? "text-amber-600"
                                  : "text-slate-700"
                            }`}
                          >
                            {item.stock}
                          </span>
                          {isOutOfStock(item.stock) ? (
                            <Badge variant="red">Habis</Badge>
                          ) : isLowStock(item.stock, item.low_stock_threshold) ? (
                            <Badge variant="amber">Tipis</Badge>
                          ) : null}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={item.is_active ? "green" : "red"}>
                        {item.is_active ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => openEdit(item)}
                          className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-green-800 transition hover:bg-green-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit Menu" : "Tambah Menu"}
        subtitle="Isi detail menu minuman"
        footer={
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="rounded-xl bg-green-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800 disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Nama Menu
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
              placeholder="Contoh: Jasmine Milk Tea"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Kategori
            </label>
            <select
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
            >
              <option value="">Pilih kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Promo
            </label>
            <select
              value={promoType}
              onChange={(e) => setPromoType(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
            >
              {PROMOS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-slate-400">
              Promo dihitung otomatis per menu saat bayar.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Harga Reguler
              </label>
              <input
                required
                type="number"
                value={priceR}
                onChange={(e) => setPriceR(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
                placeholder="15000"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Harga Large
              </label>
              <input
                required
                type="number"
                value={priceL}
                onChange={(e) => setPriceL(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
                placeholder="18000"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Stok
              </label>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
                placeholder="Kosong = tidak dilacak"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Stok 0 membuat menu otomatis nonaktif.
              </p>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Batas stok tipis
              </label>
              <input
                type="number"
                min={0}
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
                placeholder="5"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Peringatan muncul saat stok ≤ angka ini.
              </p>
            </div>
          </div>
           <div>
             <label className="mb-1.5 block text-sm font-medium text-slate-700">
               Gambar <span className="text-slate-400">(opsional)</span>
             </label>
             <input
               type="file"
               accept="image/*"
               onChange={async (e) => {
                 const file = e.target.files?.[0];
                 if (!file) return;
                 const fd = new FormData();
                 fd.append("file", file);
                 const res = await fetch("/api/upload", { method: "POST", body: fd });
                 if (res.ok) {
                   const data = await res.json();
                   setImageUrl(data.url);
                 }
               }}
               className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
             />
             {imageUrl && (
               <img src={imageUrl} alt="preview" className="mt-2 h-20 w-20 rounded-lg object-cover" />
             )}
           </div>
        </form>
      </Modal>
    </div>
  );
}