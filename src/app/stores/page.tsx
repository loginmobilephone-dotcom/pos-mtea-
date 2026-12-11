"use client";

import { useState, useEffect, useCallback } from "react";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Loader from "@/components/ui/Loader";
import EmptyState from "@/components/ui/EmptyState";
import Badge from "@/components/ui/Badge";

type Store = {
  id: string;
  name: string;
  address: string;
  phone: string;
  tagline: string;
  logo_url: string;
  ppn_rate: number;
  is_active: number;
  created_at: string;
};

export default function StoresPage() {
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Store | null>(null);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [tagline, setTagline] = useState("");
  const [ppnPct, setPpnPct] = useState("11");
  const [saving, setSaving] = useState(false);

  const loadStores = useCallback(async () => {
    const res = await fetch("/api/stores");
    if (res.ok) setStores(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadStores();
  }, [loadStores]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setAddress("");
    setPhone("");
    setTagline("");
    setPpnPct("11");
    setFormOpen(true);
  };

  const openEdit = (s: Store) => {
    setEditing(s);
    setName(s.name);
    setAddress(s.address || "");
    setPhone(s.phone || "");
    setTagline(s.tagline || "");
    setPpnPct(String(Math.round((s.ppn_rate || 0.11) * 100)));
    setFormOpen(true);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    const body = JSON.stringify({
      name,
      address,
      phone,
      tagline,
      ppn_rate: (parseFloat(ppnPct || "0") || 0) / 100,
    });
    try {
      await fetch(editing ? `/api/stores/${editing.id}` : "/api/stores", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      setFormOpen(false);
      setEditing(null);
      await loadStores();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus toko ini?")) return;
    await fetch(`/api/stores/${id}`, { method: "DELETE" });
    await loadStores();
  };

  return (
    <div className="mx-auto max-w-4xl animate-fade-in">
      <PageHeader
        icon="🏪"
        title="Toko"
        subtitle="Informasi toko, kontak, dan tarif pajak."
        actions={
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-green-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-green-900/20 transition hover:bg-green-800"
          >
            <span className="text-base leading-none">+</span> Tambah Toko
          </button>
        }
      />

      {loading ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <Loader label="Memuat data toko..." />
        </div>
      ) : stores.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <EmptyState
            icon="🏪"
            title="Belum ada toko"
            description="Tambahkan data toko untuk memulai."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {stores.map((s) => (
            <div
              key={s.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-900/5 text-lg ring-1 ring-green-900/10">
                    🏪
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{s.name}</p>
                    <p className="text-[11px] uppercase tracking-wide text-slate-400">
                      {s.tagline || "—"}
                    </p>
                  </div>
                </div>
                <Badge variant={s.is_active ? "green" : "red"}>
                  {s.is_active ? "Aktif" : "Nonaktif"}
                </Badge>
              </div>

              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-400">Alamat</dt>
                  <dd className="text-right text-slate-700">
                    {s.address || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-400">Telepon</dt>
                  <dd className="text-right text-slate-700">{s.phone || "—"}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-400">PPN</dt>
                  <dd className="text-right font-medium text-green-800">
                    {Math.round((s.ppn_rate || 0) * 100)}%
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                <button
                  onClick={() => openEdit(s)}
                  className="flex-1 rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-green-800 transition hover:bg-green-50"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(s.id)}
                  className="flex-1 rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit Toko" : "Tambah Toko"}
        subtitle="Data ini tampil pada struk dan laporan"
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
              Nama Toko
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Tagline
            </label>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
              placeholder="Tea For Every Mood"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Alamat
            </label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Telepon
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                PPN (%)
              </label>
              <input
                type="number"
                step="0.1"
                value={ppnPct}
                onChange={(e) => setPpnPct(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}