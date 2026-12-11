"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Loader from "@/components/ui/Loader";
import EmptyState from "@/components/ui/EmptyState";
import Badge from "@/components/ui/Badge";

type User = {
  id: string;
  store_id: string;
  username: string;
  role: string;
  is_active: number;
  created_at: string;
  store_name: string;
};

const USERS_KEY = "mtea_pos_users";

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("kasir");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const persist = (list: User[]) => {
    setUsers(list);
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(list));
    } catch {}
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let stored: User[] | null = null;
      try {
        const raw = localStorage.getItem(USERS_KEY);
        if (raw) stored = JSON.parse(raw);
      } catch {}

      try {
        const res = await fetch("/api/users");
        if (res.ok) {
          const data = await res.json();
          if (!cancelled && Array.isArray(data) && data.length > 0) {
            // Merge server users with locally added ones
            const serverIds = new Set(data.map((u: User) => u.id));
            const localOnly = (stored || []).filter(
              (u) => !serverIds.has(u.id)
            );
            persist([...data, ...localOnly]);
            setLoading(false);
            return;
          }
        }
      } catch {}

      if (!cancelled) {
        if (stored && stored.length > 0) setUsers(stored);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    setError("");
    const storeId = users[0]?.store_id || "store_default";
    const newUser: User = {
      id: "user_" + Date.now(),
      store_id: storeId,
      username,
      role,
      is_active: 1,
      created_at: new Date().toISOString(),
      store_name: users[0]?.store_name || "M - Tea For Every Mood",
    };

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          password,
          role,
          store_id: storeId,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        persist([
          ...users,
          {
            ...newUser,
            id: created.id || newUser.id,
            store_name: newUser.store_name,
          },
        ]);
      } else {
        // Server/DB unavailable (e.g. demo mode) — keep locally
        persist([...users, newUser]);
      }
    } catch {
      persist([...users, newUser]);
    } finally {
      setSaving(false);
      setFormOpen(false);
      setUsername("");
      setPassword("");
      setRole("kasir");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus pengguna ini?")) return;
    persist(users.filter((u) => u.id !== id));
    try {
      await fetch(`/api/users/${id}`, { method: "DELETE" });
    } catch {}
  };

  const toggleActive = async (u: User) => {
    const next = u.is_active ? 0 : 1;
    persist(
      users.map((x) => (x.id === u.id ? { ...x, is_active: next } : x))
    );
    try {
      await fetch(`/api/users/${u.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: next }),
      });
    } catch {}
  };

  return (
    <div className="mx-auto max-w-4xl animate-fade-in">
      <PageHeader
        icon="👥"
        title="Pengguna"
        subtitle="Kelola akun kasir dan administrator."
        actions={
          <button
            onClick={() => setFormOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-green-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-green-900/20 transition hover:bg-green-800"
          >
            <span className="text-base leading-none">+</span> Tambah Pengguna
          </button>
        }
      />

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {loading ? (
          <Loader label="Memuat pengguna..." />
        ) : users.length === 0 ? (
          <EmptyState
            icon="👥"
            title="Belum ada pengguna"
            description="Tambahkan akun untuk mulai mengelola akses."
          />
        ) : (
          <ul className="divide-y divide-slate-50">
            {users.map((u) => (
              <li
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-slate-50/60"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-green-800 to-green-950 text-sm font-bold uppercase text-white">
                    {u.username.charAt(0)}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {u.username}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {u.store_name}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={u.role === "admin" ? "amber" : "slate"}>
                    {u.role === "admin" ? "Admin" : "Kasir"}
                  </Badge>
                  <button onClick={() => toggleActive(u)}>
                    <Badge variant={u.is_active ? "green" : "red"}>
                      {u.is_active ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </button>
                  <button
                    onClick={() => handleDelete(u.id)}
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
        title="Tambah Pengguna"
        subtitle="Buat akun kasir atau administrator baru"
        footer={
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              onClick={handleCreate}
              disabled={saving}
              className="rounded-xl bg-green-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800 disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        }
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Username
            </label>
            <input
              required
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
              placeholder="nama kasir"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
              placeholder="••••••••"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Peran
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "kasir", label: "Kasir" },
                { value: "admin", label: "Admin" },
              ].map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRole(r.value)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                    role === r.value
                      ? "border-green-900 bg-green-900 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}