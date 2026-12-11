"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Loader from "@/components/ui/Loader";
import EmptyState from "@/components/ui/EmptyState";
import Badge from "@/components/ui/Badge";
import { formatRupiah } from "@/data/menu";
import {
  computeSummary,
  closeShift,
  formatDateTime,
  getOpenShift,
  getShiftHistory,
  getTransactionsInWindow,
  openShift,
  type Shift,
  type ShiftSummary,
} from "@/lib/shift";
import { buildSalesReportLines } from "@/lib/report-lines";
import { printDocument } from "@/lib/print";

type SessionUser = { username: string; role: string; storeName: string };

export default function ShiftPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [shift, setShift] = useState<Shift | null>(null);
  const [history, setHistory] = useState<Shift[]>([]);
  const [summary, setSummary] = useState<ShiftSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const [openCash, setOpenCash] = useState("");
  const [closingCash, setClosingCash] = useState("");
  const [note, setNote] = useState("");
  const [closeModal, setCloseModal] = useState(false);
  const [report, setReport] = useState<{ shift: Shift; live: boolean } | null>(
    null
  );

  const refresh = useCallback(() => {
    const open = getOpenShift();
    setShift(open);
    setHistory(getShiftHistory());
    setSummary(open ? computeSummary(open.openedAt) : null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) setUser(data.user ?? data);
        }
      } catch {}
      if (!cancelled) {
        refresh();
        setLoading(false);
      }
    })();

    const onChange = () => refresh();
    window.addEventListener("mtea-shift-change", onChange);
    window.addEventListener("storage", onChange);
    window.addEventListener("focus", onChange);
    return () => {
      cancelled = true;
      window.removeEventListener("mtea-shift-change", onChange);
      window.removeEventListener("storage", onChange);
      window.removeEventListener("focus", onChange);
    };
  }, [refresh]);

  const expectedCash = useMemo(
    () => (shift ? shift.openingCash + (summary?.cashSales || 0) : 0),
    [shift, summary]
  );

  const closingNum = parseInt(closingCash) || 0;
  const difference = closingNum - expectedCash;

  const handleOpen = (e: React.FormEvent) => {
    e.preventDefault();
    openShift(user?.username || "kasir", parseInt(openCash) || 0);
    setOpenCash("");
    refresh();
  };

  const handleClose = (e: React.FormEvent) => {
    e.preventDefault();
    const closed = closeShift({
      closedBy: user?.username || "kasir",
      closingCash: closingNum,
      note,
    });
    setCloseModal(false);
    setClosingCash("");
    setNote("");
    refresh();
    if (closed) setReport({ shift: closed, live: false });
  };

  const buildReport = (s: Shift, live: boolean) => {
    const txs = getTransactionsInWindow(
      s.openedAt,
      live ? undefined : s.closedAt
    );
    const map = new Map<string, { name: string; qty: number; total: number }>();
    for (const t of txs) {
      if (t.is_voided) continue;
      for (const it of t.items || []) {
        const name = it.menu_item_name || it.name || "Lainnya";
        const cur = map.get(name) || { name, qty: 0, total: 0 };
        cur.qty += it.quantity || 0;
        cur.total += it.total || 0;
        map.set(name, cur);
      }
    }
    const itemsSold = [...map.values()].sort((a, b) => b.qty - a.qty);
    return buildSalesReportLines({
      storeName: user?.storeName || "M - Tea For Every Mood",
      title: live ? "RINGKASAN TOKO (LIVE)" : "LAPORAN TUTUP TOKO",
      periodLabel: formatDateTime(s.openedAt),
      transactions: txs,
      itemsSold,
      openingCash: s.openingCash,
      closingCash: live ? undefined : s.closingCash,
      expectedCash: live
        ? s.openingCash + computeSummary(s.openedAt).cashSales
        : s.expectedCash,
      difference: live ? undefined : s.difference,
      cashier: s.openedBy,
    });
  };

  const handlePrintReport = (s: Shift, live: boolean) => {
    printDocument(
      live ? "Ringkasan Toko" : "Laporan Tutup Toko",
      buildReport(s, live)
    );
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <Loader label="Memuat status toko..." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl animate-fade-in">
      <PageHeader
        icon="🏪"
        title="Buka / Tutup Toko"
        subtitle="Kelola sesi kasir dan rekap kas harian."
        actions={
          shift ? (
            <Badge variant="green">
              <span className="h-1.5 w-1.5 rounded-full bg-green-600" />
              Toko Buka
            </Badge>
          ) : (
            <Badge variant="slate">Toko Tutup</Badge>
          )
        }
      />

      {!shift ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-900/5 text-xl ring-1 ring-green-900/10">
              🔓
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">
                Toko belum dibuka
              </p>
              <p className="text-xs text-slate-500">
                Masukkan kas awal untuk memulai sesi penjualan hari ini.
              </p>
            </div>
          </div>
          <form onSubmit={handleOpen} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Kas Awal (Rp)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={openCash}
                onChange={(e) =>
                  setOpenCash(e.target.value.replace(/[^0-9]/g, ""))
                }
                placeholder="0"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-mono text-lg font-semibold text-slate-900 outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {[0, 100000, 200000, 500000].map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => setOpenCash(String(amount))}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-green-700/40 hover:bg-green-50 hover:text-green-800"
                  >
                    {amount === 0 ? "Tanpa kas" : formatRupiah(amount)}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-green-900 py-3.5 text-sm font-bold text-white shadow-lg shadow-green-900/20 transition hover:bg-green-800"
            >
              Buka Toko Sekarang
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 text-sm font-bold text-green-900">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-green-600" />
                  Toko Sedang Buka
                </p>
                <p className="mt-1 text-xs text-green-700">
                  Dibuka {formatDateTime(shift.openedAt)} oleh {shift.openedBy}
                </p>
                <p className="text-xs text-green-700">
                  Kas awal {formatRupiah(shift.openingCash)}
                </p>
              </div>
              <button
                onClick={() => {
                  handlePrintReport(shift, true);
                }}
                className="rounded-xl border border-green-700/20 bg-white px-3 py-2 text-xs font-semibold text-green-800 transition hover:bg-green-50"
              >
                Cetak Ringkasan
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-white/70 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-green-700/70">
                  Transaksi
                </p>
                <p className="text-lg font-bold text-green-950">
                  {summary?.count || 0}
                </p>
              </div>
              <div className="rounded-xl bg-white/70 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-green-700/70">
                  Omzet
                </p>
                <p className="text-lg font-bold text-green-950">
                  {formatRupiah(summary?.revenue || 0)}
                </p>
              </div>
              <div className="rounded-xl bg-white/70 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-green-700/70">
                  Tunai
                </p>
                <p className="text-lg font-bold text-green-950">
                  {formatRupiah(summary?.cashSales || 0)}
                </p>
              </div>
              <div className="rounded-xl bg-white/70 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-green-700/70">
                  Kas di Laci (est.)
                </p>
                <p className="text-lg font-bold text-green-950">
                  {formatRupiah(expectedCash)}
                </p>
              </div>
            </div>

            <button
              onClick={() => setCloseModal(true)}
              className="mt-4 w-full rounded-xl bg-red-600 py-3 text-sm font-bold text-white shadow-lg shadow-red-600/20 transition hover:bg-red-700"
            >
              Tutup Toko &amp; Cetak Laporan
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <p className="text-xs text-slate-500">
              Non-tunai hari ini{" "}
              <span className="font-semibold text-slate-800">
                {formatRupiah(summary?.nonCashSales || 0)}
              </span>{" "}
              · PPN terkumpul{" "}
              <span className="font-semibold text-slate-800">
                {formatRupiah(summary?.ppn || 0)}
              </span>{" "}
              · Dibatalkan{" "}
              <span className="font-semibold text-slate-800">
                {summary?.voidedCount || 0}
              </span>
            </p>
          </div>
        </div>
      )}

      {/* History */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-4 py-3">
          <h3 className="text-sm font-bold text-slate-900">Riwayat Sesi Toko</h3>
        </div>
        {history.length === 0 ? (
          <EmptyState
            icon="🗂️"
            title="Belum ada sesi tertutup"
            description="Riwayat buka/tutup toko akan muncul di sini."
          />
        ) : (
          <ul className="divide-y divide-slate-50">
            {history.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatDateTime(s.openedAt)} —{" "}
                    {s.closedAt ? formatDateTime(s.closedAt) : "-"}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {s.summary.count} transaksi · Omzet{" "}
                    {formatRupiah(s.summary.revenue)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      (s.difference || 0) === 0
                        ? "green"
                        : (s.difference || 0) > 0
                        ? "amber"
                        : "red"
                    }
                  >
                    Selisih {formatRupiah(s.difference || 0)}
                  </Badge>
                  <button
                    onClick={() => setReport({ shift: s, live: false })}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-green-800 transition hover:bg-green-50"
                  >
                    Lihat
                  </button>
                  <button
                    onClick={() => handlePrintReport(s, false)}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
                  >
                    Cetak
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Close modal */}
      <Modal
        open={closeModal}
        onClose={() => setCloseModal(false)}
        title="Tutup Toko"
        subtitle="Hitung kas akhir dan tutup sesi penjualan"
        footer={
          <div className="flex gap-2">
            <button
              onClick={() => setCloseModal(false)}
              className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              onClick={handleClose}
              className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/20 transition hover:bg-red-700"
            >
              Tutup &amp; Cetak
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
            <div className="flex justify-between py-0.5">
              <span className="text-slate-500">Kas awal</span>
              <span className="font-medium text-slate-800">
                {formatRupiah(shift?.openingCash || 0)}
              </span>
            </div>
            <div className="flex justify-between py-0.5">
              <span className="text-slate-500">Penjualan tunai</span>
              <span className="font-medium text-slate-800">
                {formatRupiah(summary?.cashSales || 0)}
              </span>
            </div>
            <div className="mt-1 flex justify-between border-t border-dashed border-slate-200 pt-1.5">
              <span className="font-semibold text-slate-700">
                Kas seharusnya
              </span>
              <span className="font-bold text-slate-900">
                {formatRupiah(expectedCash)}
              </span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Kas Akhir / Uang di Laci (Rp)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={closingCash}
              onChange={(e) =>
                setClosingCash(e.target.value.replace(/[^0-9]/g, ""))
              }
              placeholder="0"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-mono text-lg font-semibold text-slate-900 outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
            />
            <p
              className={`mt-1.5 text-xs font-medium ${
                difference === 0
                  ? "text-green-700"
                  : difference > 0
                  ? "text-amber-600"
                  : "text-red-600"
              }`}
            >
              {closingCash === ""
                ? "Masukkan kas akhir untuk melihat selisih."
                : difference === 0
                ? "Kas cocok."
                : difference > 0
                ? `Lebih ${formatRupiah(difference)} dari perkiraan.`
                : `Kurang ${formatRupiah(Math.abs(difference))} dari perkiraan.`}
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Catatan <span className="text-slate-400">(opsional)</span>
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
              placeholder="Contoh: shift siang, kasus uang kembalian"
            />
          </div>
        </div>
      </Modal>

      {/* Report preview */}
      <Modal
        open={!!report}
        onClose={() => setReport(null)}
        title={report?.live ? "Ringkasan Toko" : "Laporan Tutup Toko"}
        subtitle="Pratinjau struk laporan"
        footer={
          <div className="flex gap-2">
            <button
              onClick={() => setReport(null)}
              className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Tutup
            </button>
            <button
              onClick={() =>
                report && printDocument("Laporan Penjualan", buildReport(report.shift, report.live))
              }
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-green-900 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800"
            >
              <span aria-hidden>🖨️</span> Cetak
            </button>
          </div>
        }
      >
        <div className="rounded-md bg-slate-100 p-3">
          <div className="mx-auto max-w-[320px] rounded bg-white p-3 shadow-sm">
            <pre className="whitespace-pre-wrap font-mono text-[11px] leading-tight text-slate-900">
              {report ? buildReport(report.shift, report.live).join("\n") : ""}
            </pre>
          </div>
        </div>
      </Modal>
    </div>
  );
}