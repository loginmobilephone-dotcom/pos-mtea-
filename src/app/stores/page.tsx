"use client";

import { useState, useEffect, useCallback } from "react";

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
  const [ppnRate, setPpnRate] = useState("0.11");

  const loadStores = useCallback(async () => {
    const res = await fetch("/api/stores");
    if (res.ok) {
      const data = await res.json();
      setStores(data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadStores();
  }, [loadStores]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body: Record<string, unknown> = {
      name,
      address,
      phone,
      tagline,
      ppn_rate: parseFloat(ppnRate),
    };

    if (editing) {
      await fetch(`/api/stores/${editing.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } else {
      await fetch("/api/stores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    }

    setFormOpen(false);
    setEditing(null);
    setName("");
    setAddress("");
    setPhone("");
    setTagline("");
    setPpnRate("0.11");
    await loadStores();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus toko ini?")) return;
    await fetch(`/api/stores/${id}`, { method: "DELETE" });
    await loadStores();
  };

  return (
    <div className="min-h-screen bg-green-50 text-green-900">
      <header className="bg-white border-b border-green-100 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">Kelola Toko</h1>
            <p className="text-sm text-green-500">
              Kelola cabang dan lokasi toko M - Tea For Every Mood
            </p>
          </div>
          <button
            onClick={() => {
              setEditing(null);
              setName("");
              setAddress("");
              setPhone("");
              setTagline("");
              setPpnRate("0.11");
              setFormOpen(true);
            }}
            className="bg-green-900 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-800 flex items-center gap-2"
          >
            <span>+</span> Tambah Toko
          </button>
        </div>
      </header>

      <div className="p-6">
        {loading ? (
          <div className="text-center py-10">Memuat data toko...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full bg-white rounded-xl border border-green-100">
              <thead>
                <tr className="bg-green-50 border-b border-green-100">
                  <th className="px-4 py-3 text-left text-xs font-bold text-green-600 uppercase">
                    Nama Toko
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-green-600 uppercase">
                    Alamat
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-green-600 uppercase">
                    Telepon
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-green-600 uppercase">
                    Tagline
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-green-600 uppercase">
                    PPN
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
                {stores.map((s) => (
                  <tr key={s.id} className="border-b border-green-50 last:border-0">
                    <td className="px-4 py-3">
                      <span className="font-medium">{s.name}</span>
                    </td>
                    <td className="px-4 py-3">{s.address || "-"}</td>
                    <td className="px-4 py-3">{s.phone || "-"}</td>
                    <td className="px-4 py-3">{s.tagline || "-"}</td>
                    <td className="px-4 py-3">{s.ppn_rate * 100}%</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          s.is_active
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {s.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => {
                          setEditing(s);
                          setName(s.name);
                          setAddress(s.address);
                          setPhone(s.phone);
                          setTagline(s.tagline);
                          setPpnRate(String(s.ppn_rate));
                          setFormOpen(true);
                        }}
                        className="text-green-700 hover:text-green-900 mr-3"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(s.id)}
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
              {editing ? "Edit Toko" : "Tambah Toko"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Nama Toko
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
                  Alamat
                </label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 border border-green-200 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Telepon
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-green-200 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Tagline
                </label>
                <input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="w-full px-3 py-2 border border-green-200 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Tarif PPN (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={ppnRate}
                  onChange={(e) => setPpnRate(e.target.value)}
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
