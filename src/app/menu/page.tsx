"use client";

import { useState, useEffect, useCallback } from "react";

type MenuItem = {
  id: string;
  store_id: string;
  category_id: string;
  category_name: string;
  name: string;
  price_r: number;
  price_l: number;
  image_url: string | null;
  is_active: number;
  created_at: string;
};

type Category = {
  id: string;
  name: string;
};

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

  const loadData = useCallback(async () => {
    const [itemsRes, catsRes] = await Promise.all([
      fetch("/api/menu"),
      fetch("/api/categories"),
    ]);
    if (itemsRes.ok) {
      const data = await itemsRes.json();
      setItems(data);
    }
    if (catsRes.ok) {
      const data = await catsRes.json();
      setCategories(data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      await fetch(`/api/menu/${editing.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category_id: categoryId,
          name,
          price_r: parseInt(priceR),
          price_l: parseInt(priceL),
          image_url: imageUrl,
        }),
      });
    } else {
      await fetch("/api/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category_id: categoryId,
          name,
          price_r: parseInt(priceR),
          price_l: parseInt(priceL),
          image_url: imageUrl,
        }),
      });
    }
    setFormOpen(false);
    setEditing(null);
    setCategoryId("");
    setName("");
    setPriceR("");
    setPriceL("");
    setImageUrl("");
    await loadData();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus item menu ini?")) return;
    await fetch(`/api/menu/${id}`, { method: "DELETE" });
    await loadData();
  };

  return (
    <div className="min-h-screen bg-green-50 text-green-900">
      <header className="bg-white border-b border-green-100 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">Kelola Menu</h1>
            <p className="text-sm text-green-500">
              Kelola item menu M - Tea For Every Mood
            </p>
          </div>
          <button
            onClick={() => {
              setEditing(null);
              setCategoryId("");
              setName("");
              setPriceR("");
              setPriceL("");
              setFormOpen(true);
            }}
            className="bg-green-900 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-800 flex items-center gap-2"
          >
            <span>+</span> Tambah Menu
          </button>
        </div>
      </header>

      <div className="p-6">
        {loading ? (
          <div className="text-center py-10">Memuat data menu...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full bg-white rounded-xl border border-green-100">
              <thead>
                <tr className="bg-green-50 border-b border-green-100">
                  <th className="px-4 py-3 text-left text-xs font-bold text-green-600 uppercase">
                    Nama Menu
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-green-600 uppercase">
                    Kategori
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-green-600 uppercase">
                    Harga R
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-green-600 uppercase">
                    Harga L
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-green-600 uppercase">
                    Status
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-green-600 uppercase">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-green-50 last:border-0">
                    <td className="px-4 py-3">
                      <span className="font-medium">{item.name}</span>
                    </td>
                    <td className="px-4 py-3">{item.category_name}</td>
                    <td className="px-4 py-3 text-right">
                      Rp{item.price_r.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      Rp{item.price_l.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          item.is_active
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {item.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => {
                          setEditing(item);
                          setCategoryId(item.category_id);
                          setName(item.name);
                          setPriceR(String(item.price_r));
                          setPriceL(String(item.price_l));
                          setImageUrl(item.image_url || "");
                          setFormOpen(true);
                        }}
                        className="text-green-700 hover:text-green-900 mr-3"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {formOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold mb-4">
              {editing ? "Edit Menu" : "Tambah Menu"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Kategori
                </label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3 py-2 border border-green-200 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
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
                <label className="block text-sm font-medium mb-1">
                  Nama Menu
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-green-200 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Harga R (Rp)
                </label>
                <input
                  required
                  type="number"
                  value={priceR}
                  onChange={(e) => setPriceR(e.target.value)}
                  className="w-full px-3 py-2 border border-green-200 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Harga L (Rp)
                </label>
                <input
                  required
                  type="number"
                  value={priceL}
                  onChange={(e) => setPriceL(e.target.value)}
                  className="w-full px-3 py-2 border border-green-200 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  URL Gambar
                </label>
                <input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://contoh.com/gambar.jpg"
                  className="w-full px-3 py-2 border border-green-200 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setFormOpen(false);
                    setEditing(null);
                  }}
                  className="px-4 py-2 border border-green-200 rounded-lg text-green-700 hover:bg-green-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-green-900 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-800"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
