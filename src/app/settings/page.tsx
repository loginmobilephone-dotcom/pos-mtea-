"use client";

import { useState, useEffect, useCallback } from "react";
import PageHeader from "@/components/ui/PageHeader";
import Loader from "@/components/ui/Loader";

export default function SettingsPage() {
  const [store, setStore] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [tagline, setTagline] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [ppnPct, setPpnPct] = useState("11");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/stores");
    if (res.ok) {
      const data = await res.json();
      const s = Array.isArray(data) ? data[0] : data;
      setStore(s);
      if (s) {
        setName(s.name || "");
        setAddress(s.address || "");
        setPhone(s.phone || "");
        setTagline(s.tagline || "");
        setLogoUrl(s.logo_url || "");
        setPpnPct(String(Math.round((s.ppn_rate || 0.11) * 100)));
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      if (store?.id) {
        await fetch(`/api/stores/${store.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            address,
            phone,
            tagline,
            logo_url: logoUrl,
            ppn_rate: (parseFloat(ppnPct || "0") || 0) / 100,
          }),
        });
      } else {
        await fetch("/api/stores", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            address,
            phone,
            tagline,
            logo_url: logoUrl,
            ppn_rate: (parseFloat(ppnPct || "0") || 0) / 100,
          }),
        });
      }
      setMsg("Tersimpan");
      await load();
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm"><Loader label="Memuat..." /></div>;

  return (
    <div className="mx-auto max-w-2xl animate-fade-in">
      <PageHeader icon="⚙️" title="Pengaturan" subtitle="Brand, nama toko, alamat, dan lain-lain." />
      <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Nama Toko / Brand</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Tagline</label>
          <input value={tagline} onChange={(e) => setTagline(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Alamat</label>
          <textarea value={address} onChange={(e) => setAddress(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" rows={3} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Telepon</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Logo</label>
          <input type="file" accept="image/*" onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const fd = new FormData();
            fd.append("file", file);
            const res = await fetch("/api/upload", { method: "POST", body: fd });
            if (res.ok) { const d = await res.json(); setLogoUrl(d.url); }
          }} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
          {logoUrl && <img src={logoUrl} alt="logo" className="mt-2 h-16 w-16 rounded-lg object-cover" />}
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">PPN (%)</label>
          <input type="number" value={ppnPct} onChange={(e) => setPpnPct(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" disabled={saving} className="rounded-xl bg-green-900 px-4 py-2.5 text-sm font-semibold text-white">
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
          {msg && <span className="text-sm text-green-700">{msg}</span>}
        </div>
      </form>
    </div>
  );
}
