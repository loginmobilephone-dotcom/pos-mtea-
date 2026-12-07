"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type User = {
  id: string;
  store_id: string;
  username: string;
  role: string;
  is_active: number;
  created_at: string;
  store_name: string;
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/users")
      .then((r) => r.json())
      .then((data) => setUsers(data || []))
      .catch(() => setError("Failed to load users"))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus pengguna ini?")) return;
    await fetch(`/api/users/${id}`, { method: "DELETE" });
    setUsers(users.filter((u) => u.id !== id));
  };

  if (loading) return <div className="p-4">Memuat data...</div>;
  if (error) return <div className="p-4 text-red-500">{error}</div>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Manajemen Pengguna</h1>
        <Link
          href="/users/create"
          className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
        >
          Tambah Pengguna
        </Link>
      </div>

      <table className="w-full border-collapse border border-gray-200">
        <thead>
          <tr className="bg-gray-100">
            <th className="border border-gray-200 p-2">Nama Pengguna</th>
            <th className="border border-gray-200 p-2">Toko</th>
            <th className="border border-gray-200 p-2">Peran</th>
            <th className="border border-gray-200 p-2">Status</th>
            <th className="border border-gray-200 p-2">Dibuat</th>
            <th className="border border-gray-200 p-2">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="hover:bg-gray-50">
              <td className="border border-gray-200 p-2">{u.username}</td>
              <td className="border border-gray-200 p-2">{u.store_name}</td>
              <td className="border border-gray-200 p-2">{u.role}</td>
              <td className="border border-gray-200 p-2">
                {u.is_active ? "Aktif" : "Nonaktif"}
              </td>
              <td className="border border-gray-200 p-2">{u.created_at}</td>
              <td className="border border-gray-200 p-2">
                <button
                  onClick={() => handleDelete(u.id)}
                  className="text-red-500 text-xs underline"
                >
                  Hapus
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
