"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatRupiah } from "@/data/menu";
import Link from "next/link";
import Loader from "@/components/ui/Loader";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import Modal from "@/components/ui/Modal";

type CartItemType = {
  id: string;
  name: string;
  size: "R" | "L";
  basePrice: number;
  quantity: number;
  toppingNames?: string[];
  sugar?: string;
  ice?: string;
  notes?: string;
  total: number;
  isVoided?: boolean;
  voidReason?: string;
  promoType?: string;
};

type VoidRecord = {
  id: string;
  transaction_item_id: string;
  item_name: string;
  quantity: number;
  item_amount: number;
  reason: string;
  replacement_name?: string | null;
  replacement_amount?: number | null;
  difference_amount?: number | null;
  created_at: string;
  user_name?: string;
};

type TransactionDetail = {
  id: string;
  items: CartItemType[];
  subtotal: number;
  discountAmount?: number;
  ppnAmount: number;
  netAmount: number;
  grandTotal: number;
  orderMode: string;
  paymentMethod: string;
  cashAmount: number;
  change: number;
  createdAt: string;
  is_voided: number;
  cashierName: string;
  customerName?: string;
  customerPhone?: string;
  voids?: VoidRecord[];
};

type MenuOption = {
  id: string;
  name: string;
  price_r: number;
  price_l: number;
  promo_type?: string;
};

export default function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [tx, setTx] = useState<TransactionDetail | null>(null);
  const [menu, setMenu] = useState<MenuOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [voidTarget, setVoidTarget] = useState<CartItemType | null>(null);
  const [reason, setReason] = useState("");
  const [replacementId, setReplacementId] = useState("");
  const [replacementSize, setReplacementSize] = useState<"R" | "L">("R");
  const [replacementQty, setReplacementQty] = useState(1);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const load = useCallback(async () => {
    const { id } = await params;
    const res = await fetch(`/api/transactions/${id}`);
    if (!res.ok) {
      setError("Transaksi tidak ditemukan");
      setLoading(false);
      return;
    }
    setTx(await res.json());
    setLoading(false);
  }, [params]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await load();
        const menuRes = await fetch("/api/menu");
        if (menuRes.ok && !cancelled) setMenu(await menuRes.json());
      } catch {
        if (!cancelled) {
          setError("Gagal memuat detail transaksi");
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  const selectedMenu = useMemo(
    () => menu.find((m) => m.id === replacementId),
    [menu, replacementId]
  );

  const replacementUnitPrice = selectedMenu
    ? replacementSize === "L"
      ? selectedMenu.price_l
      : selectedMenu.price_r
    : 0;
  const replacementTotal = replacementUnitPrice * replacementQty;
  const estimatedTotal = tx
    ? tx.grandTotal - (voidTarget?.total || 0) + replacementTotal
    : 0;

  const openVoid = (item: CartItemType) => {
    setVoidTarget(item);
    setReason("");
    setReplacementId("");
    setReplacementSize(item.size || "R");
    setReplacementQty(item.quantity);
    setFormError("");
  };

  const submitVoid = async () => {
    if (!voidTarget || !tx) return;
    if (!reason.trim()) {
      setFormError("Alasan void wajib diisi.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const res = await fetch(`/api/transactions/${tx.id}/void-item`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: voidTarget.id,
          reason: reason.trim(),
          replacement: selectedMenu
            ? {
                menuItemId: selectedMenu.id,
                name: selectedMenu.name,
                size: replacementSize,
                basePrice: replacementUnitPrice,
                quantity: replacementQty,
                promoType: selectedMenu.promo_type || "none",
              }
            : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data?.error || "Gagal memproses void.");
        return;
      }
      setVoidTarget(null);
      await load();
    } catch {
      setFormError("Gagal memproses void.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <Loader label="Memuat detail transaksi..." />
      </div>
    );
  }
  if (error) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <EmptyState
          icon="🔎"
          title="Transaksi tidak ditemukan"
          description={error}
          action={
            <Link
              href="/pos"
              className="rounded-xl bg-green-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800"
            >
              Kembali ke Kasir
            </Link>
          }
        />
      </div>
    );
  }
  if (!tx) return null;

  return (
    <div className="mx-auto max-w-2xl animate-fade-in">
      <div className="mb-5 flex items-center justify-between">
        <Link
          href="/pos"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-800"
        >
          <span aria-hidden>←</span> Kembali ke Kasir
        </Link>
        {tx.is_voided ? (
          <Badge variant="red">DIBATALKAN</Badge>
        ) : (
          <Badge variant="green">SELESAI</Badge>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Transaksi #{tx.id.slice(-8)}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {new Date(tx.createdAt).toLocaleString("id-ID")} · Kasir:{" "}
            {tx.cashierName || "—"}
          </p>
          {(tx.customerName || tx.customerPhone) && (
            <p className="mt-0.5 text-sm text-slate-500">
              👤 {tx.customerName || "-"}
              {tx.customerPhone ? ` · ${tx.customerPhone}` : ""}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 px-5 py-4">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
              Mode
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-800">
              {tx.orderMode}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
              Pembayaran
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-800">
              {tx.paymentMethod}
            </p>
          </div>
        </div>

        <div className="px-5">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Item
          </h2>
          <ul className="divide-y divide-slate-50">
            {tx.items.map((item) => (
              <li
                key={item.id}
                className={`flex items-start justify-between gap-3 py-3 ${
                  item.isVoided ? "opacity-70" : ""
                }`}
              >
                <div>
                  <p
                    className={`text-sm font-semibold ${
                      item.isVoided
                        ? "text-slate-500 line-through"
                        : "text-slate-900"
                    }`}
                  >
                    {item.name}{" "}
                    <span className="text-xs font-normal text-slate-400">
                      ({item.size})
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {item.quantity} × {formatRupiah(item.basePrice)}
                    {item.toppingNames?.length
                      ? ` · +${item.toppingNames.join(", ")}`
                      : ""}
                  </p>
                  {(item.sugar || item.ice || item.notes) && (
                    <p className="text-[11px] text-slate-400">
                      {[
                        item.sugar ? `Gula: ${item.sugar}` : "",
                        item.ice ? `Es: ${item.ice}` : "",
                        item.notes ? `Catatan: ${item.notes}` : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  {item.isVoided && (
                    <p className="mt-1 text-[11px] font-medium text-red-600">
                      VOID{item.voidReason ? ` · ${item.voidReason}` : ""}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span
                    className={`text-sm font-semibold ${
                      item.isVoided
                        ? "text-slate-400 line-through"
                        : "text-slate-900"
                    }`}
                  >
                    {formatRupiah(item.total)}
                  </span>
                  {!tx.is_voided && !item.isVoided && (
                    <button
                      onClick={() => openVoid(item)}
                      className="rounded-md px-2 py-0.5 text-[10px] font-medium text-red-600 transition hover:bg-red-50"
                    >
                      Void / Tukar
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-4">
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span>{formatRupiah(tx.subtotal)}</span>
            </div>
            {(tx.discountAmount || 0) > 0 && (
              <div className="flex justify-between text-amber-600">
                <span>Diskon Promo</span>
                <span>−{formatRupiah(tx.discountAmount || 0)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-500">
              <span>PPN 11% (termasuk)</span>
              <span>{formatRupiah(tx.ppnAmount)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Net (sebelum pajak)</span>
              <span>{formatRupiah(tx.netAmount)}</span>
            </div>
            <div className="mt-1 flex justify-between border-t border-dashed border-slate-200 pt-2 font-bold text-slate-900">
              <span>Total Bayar</span>
              <span>{formatRupiah(tx.grandTotal)}</span>
            </div>
            {tx.paymentMethod === "Tunai" && (
              <>
                <div className="flex justify-between pt-1 text-slate-500">
                  <span>Tunai</span>
                  <span>{formatRupiah(tx.cashAmount)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Kembalian</span>
                  <span>{formatRupiah(tx.change)}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {!!tx.voids?.length && (
        <div className="mt-5 overflow-hidden rounded-2xl border border-red-100 bg-white shadow-sm">
          <div className="border-b border-red-50 px-5 py-3">
            <h2 className="text-sm font-bold text-slate-900">
              Catatan Void
            </h2>
            <p className="text-[11px] text-slate-400">
              Semua void pada transaksi ini, termasuk item pengganti.
            </p>
          </div>
          <ul className="divide-y divide-slate-50">
            {tx.voids.map((v) => (
              <li key={v.id} className="px-5 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {v.item_name} ×{v.quantity}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Alasan: {v.reason || "—"}
                    </p>
                    {v.replacement_name ? (
                      <p className="mt-0.5 text-[11px] text-green-700">
                        Diganti: {v.replacement_name} (
                        {formatRupiah(v.replacement_amount || 0)})
                      </p>
                    ) : (
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Tanpa item pengganti
                      </p>
                    )}
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      {new Date(v.created_at).toLocaleString("id-ID")} ·{" "}
                      {v.user_name || "—"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs text-slate-500 line-through">
                      {formatRupiah(v.item_amount || 0)}
                    </p>
                    <p
                      className={`text-xs font-semibold ${
                        (v.difference_amount || 0) < 0
                          ? "text-red-600"
                          : "text-green-700"
                      }`}
                    >
                      {(v.difference_amount || 0) < 0 ? "Kembali " : "Tambah "}
                      {formatRupiah(Math.abs(v.difference_amount || 0))}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Modal
        open={!!voidTarget}
        onClose={() => setVoidTarget(null)}
        title="Void Item"
        subtitle={
          voidTarget
            ? `${voidTarget.name} (${voidTarget.size}) ×${voidTarget.quantity}`
            : ""
        }
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setVoidTarget(null)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              onClick={submitVoid}
              disabled={saving}
              className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
            >
              {saving ? "Memproses..." : "Proses Void"}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Alasan void <span className="text-red-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              placeholder="Contoh: pembeli ganti pesanan"
              className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Tukar dengan menu lain (opsional)
            </label>
            <select
              value={replacementId}
              onChange={(e) => setReplacementId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
            >
              <option value="">Tidak, void saja</option>
              {menu.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} · {formatRupiah(m.price_r)}
                  {m.promo_type && m.promo_type !== "none" ? " · promo" : ""}
                </option>
              ))}
            </select>
          </div>

          {selectedMenu && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setReplacementSize("R")}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                    replacementSize === "R"
                      ? "border-green-900 bg-green-900 text-white"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  Regular
                </button>
                <button
                  onClick={() => setReplacementSize("L")}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                    replacementSize === "L"
                      ? "border-green-900 bg-green-900 text-white"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  Large
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Jumlah</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setReplacementQty((q) => Math.max(1, q - 1))}
                    className="h-8 w-8 rounded-lg border border-slate-200 text-sm font-bold text-slate-600"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm font-semibold">
                    {replacementQty}
                  </span>
                  <button
                    onClick={() => setReplacementQty((q) => q + 1)}
                    className="h-8 w-8 rounded-lg border border-slate-200 text-sm font-bold text-slate-600"
                  >
                    +
                  </button>
                </div>
              </div>
            </>
          )}

          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Item di-void</span>
              <span>−{formatRupiah(voidTarget?.total || 0)}</span>
            </div>
            {selectedMenu && (
              <div className="mt-0.5 flex justify-between">
                <span>Item pengganti</span>
                <span>+{formatRupiah(replacementTotal)}</span>
              </div>
            )}
            <div className="mt-1 flex justify-between border-t border-slate-200 pt-1 font-semibold text-slate-900">
              <span>Perkiraan total baru</span>
              <span>{formatRupiah(Math.max(0, estimatedTotal))}</span>
            </div>
            <p className="mt-1 text-[10px] text-slate-400">
              Total final dihitung ulang oleh sistem, termasuk promo dan PPN.
            </p>
          </div>

          {formError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {formError}
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
