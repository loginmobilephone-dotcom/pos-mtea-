"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Login gagal");
        setLoading(false);
        return;
      }

      await res.json();
      router.push("/pos");
    } catch {
      setError("Terjadi kesalahan jaringan");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-green-50 flex items-center justify-center">
      <div className="w-full max-w-md p-6">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-green-900 flex items-center justify-center mx-auto mb-4 text-white font-bold text-2xl">
            M
          </div>
          <h2 className="text-2xl font-bold text-green-900">M - Tea For Every Mood</h2>
          <p className="text-green-600 text-sm">Login Kasir POS</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-6">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-600 text-sm border border-red-100">
              {error}
            </div>
          )}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-green-700 mb-1">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-xl border border-green-200 bg-green-50 text-green-900 focus:ring-2 focus:ring-green-500 outline-none"
                placeholder="admin"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-green-700 mb-1">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-xl border border-green-200 bg-green-50 text-green-900 focus:ring-2 focus:ring-green-500 outline-none"
                placeholder="••••••"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-green-900 text-white font-bold hover:bg-green-800 disabled:opacity-50 transition"
            >
              {loading ? "Memuat..." : "Masuk"}
            </button>
          </form>
          <div className="mt-4 text-center text-xs text-green-400">
            Demo: admin / admin123 atau kasir / kasir123
          </div>
        </div>
      </div>
    </div>
  );
}
