"use client";

import { useState, useEffect, useCallback } from "react";

type Category = {
  id: string;
  store_id: string;
  name: string;
  is_active: number;
  created_at: string;
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");

  const loadCategories = useCallback(async () => {
    const res = await fetch("/api/categories");
    if (res.ok) {
      const data = await res.json();
      setCategories(data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCategories();
  }, [loadCategories]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      await fetch(`/api/categories/${editing.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
    } else {
      await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
    }
    setFormOpen(false);
    setEditing(null);
    setName("");
    await loadCategories();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus kategori ini?")) return;
    await fetch(`/api/categories/${id}`, { method: "DELETE" });
    await loadCategories();
  };

  return (
    <div className="min-h-screen bg-green-50 text-green-900">
      <header className="bg-white border-b border-green-100 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">Kelola Kategori</h1>
            <p className="text-sm text-green-500">
              Kelola kategori menu M - Tea For Every Mood
            </p>
          </div>
          <button
            onClick={() => {
              setEditing(null);
              setName("");
              setFormOpen(true);
            }}
            className="bg-green-900 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-800 flex items-center gap-2"
          >
            <span>+</span> Tambah Kategori
          </button>
        </div>
      </header>

      <div className="p-6">
        {loading ? (
          <div className="text-center py-10">Memuat data kategori...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full bg-white rounded-xl border border-green-100">
              <thead>
                <tr className="bg-green-50 border-b border-green-100">
                  <th className="px-4 py-3 text-left text-xs font-bold text-green-600 uppercase">
                    Nama Kategori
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
                {categories.map((c) => (
                  <tr key={c.id} className="border-b border-green-50 last:border-0">
                    <td className="px-4 py-3">
                      <span className="font-medium">{c.name}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          c.is_active
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {c.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => {
                          setEditing(c);
                          setName(c.name);
                          setFormOpen(true);
                        }}
                        className="text-green-700 hover:text-green-900 mr-3"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(c.id)}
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
              {editing ? "Edit Kategori" : "Tambah Kategori"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Nama Kategori
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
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
