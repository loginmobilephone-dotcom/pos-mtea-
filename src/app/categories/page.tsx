"use client";

import { useState, useEffect, useCallback } from "react";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Loader from "@/components/ui/Loader";
import EmptyState from "@/components/ui/EmptyState";
import Badge from "@/components/ui/Badge";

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
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    const res = await fetch("/api/categories");
    if (res.ok) setCategories(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setFormOpen(true);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    try {
      await fetch(
        editing ? `/api/categories/${editing.id}` : "/api/categories",
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        }
      );
      setFormOpen(false);
      setEditing(null);
      setName("");
      await loadCategories();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus kategori ini?")) return;
    await fetch(`/api/categories/${id}`, { method: "DELETE" });
    await loadCategories();
  };

  return (
    <div className="mx-auto max-w-4xl animate-fade-in">
      <PageHeader
        icon="📂"
        title="Kategori"
        subtitle="Kelompokkan menu berdasarkan jenis minuman."
        actions={
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-green-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-green-900/20 transition hover:bg-green-800"
          >
            <span className="text-base leading-none">+</span> Tambah Kategori
          </button>
        }
      />

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {loading ? (
          <Loader label="Memuat kategori..." />
        ) : categories.length === 0 ? (
          <EmptyState
            icon="📂"
            title="Belum ada kategori"
            description="Buat kategori untuk merapikan daftar menu."
          />
        ) : (
          <ul className="divide-y divide-slate-50">
            {categories.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-slate-50/60"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-900/5 text-sm font-bold text-green-900/60 ring-1 ring-green-900/10">
                    {c.name.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {c.name}
                    </p>
                    <div className="mt-0.5">
                      <Badge variant={c.is_active ? "green" : "red"}>
                        {c.is_active ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => {
                      setEditing(c);
                      setName(c.name);
                      setFormOpen(true);
                    }}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-green-800 transition hover:bg-green-50"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(c.id)}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
                  >
                    Hapus
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit Kategori" : "Tambah Kategori"}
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
        <form onSubmit={handleSubmit}>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Nama Kategori
          </label>
          <input
            required
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
            placeholder="Contoh: Milk Tea"
          />
        </form>
      </Modal>
    </div>
  );
}