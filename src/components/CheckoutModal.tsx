"use client";

import { useMemo, useState } from "react";
import { ORDER_MODES, PAYMENT_METHODS, formatRupiah } from "@/data/menu";
import Modal from "./ui/Modal";

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  subtotal: number;
  onConfirm: (data: {
    orderMode: string;
    paymentMethod: string;
    cashAmount: number;
    change: number;
    customerName?: string;
    customerPhone?: string;
  }) => void;
}

const QUICK_AMOUNTS = [20000, 50000, 100000, 150000, 200000];

export default function CheckoutModal({
  isOpen,
  onClose,
  subtotal,
  onConfirm,
}: CheckoutModalProps) {
  const [orderMode, setOrderMode] = useState<string>("Dine-in");
  const [paymentMethod, setPaymentMethod] = useState<string>("Tunai");
  const [cashAmount, setCashAmount] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  const isCash = paymentMethod === "Tunai";
  const cash = parseInt(cashAmount) || 0;
  const change = cash - subtotal;
  const cashValid = !isCash || cash >= subtotal;

  const quickAmounts = useMemo(() => {
    const set = new Set<number>([subtotal]);
    for (const a of QUICK_AMOUNTS) {
      if (a >= subtotal) set.add(a);
    }
    return [...set].sort((x, y) => x - y).slice(0, 4);
  }, [subtotal]);

  const handleConfirm = () => {
    if (!cashValid) return;
    onConfirm({
      orderMode,
      paymentMethod,
      cashAmount: isCash ? cash : subtotal,
      change: isCash ? Math.max(0, change) : 0,
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
    });
  };

  const optionClass = (selected: boolean) =>
    `rounded-xl border px-3 py-3 text-sm font-medium transition ${
      selected
        ? "border-green-900 bg-green-900 text-white shadow-sm shadow-green-900/20"
        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
    }`;

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Proses Pembayaran"
      subtitle={`Total tagihan ${formatRupiah(subtotal)}`}
      footer={
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 bg-white py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            onClick={handleConfirm}
            disabled={!cashValid}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white transition ${
              cashValid
                ? "bg-green-900 hover:bg-green-800 shadow-lg shadow-green-900/20"
                : "cursor-not-allowed bg-slate-300"
            }`}
          >
            Bayar &amp; Cetak Struk
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Mode Pesanan
          </label>
          <div className="grid grid-cols-3 gap-2">
            {ORDER_MODES.map((mode) => (
              <button
                key={mode}
                onClick={() => setOrderMode(mode)}
                className={optionClass(orderMode === mode)}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Pelanggan <span className="normal-case text-slate-400">(opsional)</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nama pelanggan"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
            />
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) =>
                setCustomerPhone(
                  e.target.value.replace(/[^0-9+\-\s]/g, "")
                )
              }
              placeholder="No. telp"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Metode Pembayaran
          </label>
          <div className="grid grid-cols-3 gap-2">
            {PAYMENT_METHODS.map((method) => (
              <button
                key={method}
                onClick={() => setPaymentMethod(method)}
                className={optionClass(paymentMethod === method)}
              >
                {method}
              </button>
            ))}
          </div>
        </div>

        {isCash && (
          <div className="animate-fade-in">
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Uang Diterima
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={cashAmount}
              onChange={(e) =>
                setCashAmount(e.target.value.replace(/[^0-9]/g, ""))
              }
              placeholder="0"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-mono text-lg font-semibold text-slate-900 shadow-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {quickAmounts.map((amount) => (
                <button
                  key={amount}
                  onClick={() => setCashAmount(String(amount))}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-green-700/40 hover:bg-green-50 hover:text-green-800"
                >
                  {amount === subtotal ? "Uang pas" : formatRupiah(amount)}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-500">Total Tagihan</span>
            <span className="font-bold text-slate-900">
              {formatRupiah(subtotal)}
            </span>
          </div>
          {isCash && (
            <div className="mt-2 flex items-center justify-between border-t border-dashed border-slate-200 pt-2 text-sm">
              <span className="text-slate-500">Kembalian</span>
              <span
                className={`font-bold ${
                  change < 0 ? "text-red-600" : "text-green-800"
                }`}
              >
                {change < 0
                  ? `Kurang ${formatRupiah(Math.abs(change))}`
                  : formatRupiah(change)}
              </span>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}