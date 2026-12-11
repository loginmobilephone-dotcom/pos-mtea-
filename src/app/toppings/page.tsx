"use client";

import { useState, useEffect, useCallback } from "react";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Loader from "@/components/ui/Loader";
import EmptyState from "@/components/ui/EmptyState";
import Badge from "@/components/ui/Badge";
import { formatRupiah } from "@/data/menu";

type Topping = {
  id: string;
  store_id: string;
  name: string;
  price: number;
  is_active: number;
  created_at: string;
};

export default function ToppingsPage() {
  const [toppings, setToppings] = useState<Topping[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Topping | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("5000");
  const [saving, setSaving] = useState(false);

  const loadToppings = useCallback(async () => {
    const res = await fetch("/api/toppings");
    if (res.ok) setToppings(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadToppings();
  }, [loadToppings]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setPrice("5000");
    setFormOpen(true);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    try {
      await fetch(editing ? `/api/toppings/${editing.id}` : "/api/toppings", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, price: parseInt(price || "0") }),
      });
      setFormOpen(false);
      setEditing(null);
      setName("");
      setPrice("5000");
      await loadToppings();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus topping ini?")) return;
    await fetch(`/api/toppings/${id}`, { method: "DELETE" });
    await loadToppings();
  };

  return (
    <div className="mx-auto max-w-4xl animate-fade-in">
      <PageHeader
        icon="🍮"
        title="Topping"
        subtitle="Atur pilihan topping dan harga tambahannya."
        actions={
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-green-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-green-900/20 transition hover:bg-green-800"
          >
            <span className="text-base leading-none">+</span> Tambah Topping
          </button>
        }
      />

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {loading ? (
          <Loader label="Memuat topping..." />
        ) : toppings.length === 0 ? (
          <EmptyState
            icon="🍮"
            title="Belum ada topping"
            description="Tambahkan topping untuk memperkaya pilihan pelanggan."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
            {toppings.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-sm transition hover:border-green-700/20 hover:shadow"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-lg ring-1 ring-amber-500/15">
                    🧋
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {t.name}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <span className="text-xs font-medium text-green-800">
                        {formatRupiah(t.price)}
                      </span>
                      <Badge variant={t.is_active ? "green" : "red"}>
                        {t.is_active ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => {
                      setEditing(t);
                      setName(t.name);
                      setPrice(String(t.price));
                      setFormOpen(true);
                    }}
                    className="rounded-lg px-2 py-1.5 text-xs font-medium text-green-800 transition hover:bg-green-50"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(t.id)}
                    className="rounded-lg px-2 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit Topping" : "Tambah Topping"}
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
              Nama Topping
            </label>
            <input
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
              placeholder="Contoh: Grass Jelly"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Harga Tambahan (Rp)
            </label>
            <input
              required
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}