"use client";

import { useState } from "react";
import { ORDER_MODES, PAYMENT_METHODS, formatRupiah } from "@/data/menu";

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  subtotal: number;
  onConfirm: (data: {
    orderMode: string;
    paymentMethod: string;
    cashAmount: number;
    change: number;
  }) => void;
}

export default function CheckoutModal({
  isOpen,
  onClose,
  subtotal,
  onConfirm,
}: CheckoutModalProps) {
  const [orderMode, setOrderMode] = useState<string>("Dine-in");
  const [paymentMethod, setPaymentMethod] = useState<string>("Tunai");
  const [cashAmount, setCashAmount] = useState("");
  const [change, setChange] = useState(0);

  const isCash = paymentMethod === "Tunai";

  const handleCashChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^0-9]/g, "");
    setCashAmount(val);
    const num = parseInt(val) || 0;
    setChange(Math.max(0, num - subtotal));
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
    >
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full max-w-md rounded-2xl shadow-xl p-6 max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-green-900">Proses Pembayaran</h2>
          <button onClick={onClose} className="text-green-400 hover:text-green-600">
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-5">
          <div>
            <label className="block text-sm font-medium text-green-700 mb-2">
              Mode Pesanan
            </label>
            <div className="grid grid-cols-3 gap-2">
              {ORDER_MODES.map((mode) => (
                <button
                  key={mode}
                  onClick={() => setOrderMode(mode)}
                  className={`px-4 py-3 rounded-xl border text-sm font-medium transition ${
                    orderMode === mode
                      ? "bg-green-900 border-green-900 text-white"
                      : "bg-white border-green-200 text-green-700 hover:bg-green-50"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-green-700 mb-2">
              Metode Pembayaran
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((method) => (
                <button
                  key={method}
                  onClick={() => setPaymentMethod(method)}
                  className={`px-4 py-3 rounded-xl border text-sm font-medium transition ${
                    paymentMethod === method
                      ? "bg-green-900 border-green-900 text-white"
                      : "bg-white border-green-200 text-green-700 hover:bg-green-50"
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>
          </div>

          {isCash && (
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-sm font-medium text-green-700">
                  Jumlah Tunai
                </label>
                <span className="text-xs text-green-400">{formatRupiah(subtotal)}</span>
              </div>
              <input
                type="text"
                value={cashAmount}
                onChange={handleCashChange}
                placeholder="Masukkan jumlah uang tunai"
                className="w-full px-4 py-3 rounded-xl border border-green-200 bg-white text-lg font-mono text-green-800 focus:ring-2 focus:ring-green-500 outline-none"
              />
              <div className="mt-2 flex justify-between">
                <span className="text-sm text-green-600">Kembalian</span>
                <span className="text-sm font-bold text-green-900">
                  {formatRupiah(change)}
                </span>
              </div>
            </div>
          )}

          <div className="bg-green-50 rounded-xl p-3 border border-green-100">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-green-600">Total</span>
              <span className="font-bold text-green-900">{formatRupiah(subtotal)}</span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-green-200 bg-white text-green-700 font-medium hover:bg-green-50"
          >
            Batal
          </button>
          <button
            onClick={() => {
              const cash = parseInt(cashAmount) || 0;
              onConfirm({
                orderMode,
                paymentMethod,
                cashAmount: cash,
                change: Math.max(0, cash - subtotal),
              });
            }}
            disabled={isCash && change < 0}
            className={`flex-1 py-3 rounded-xl font-medium transition ${
              isCash && change < 0
                ? "bg-green-200 border-green-200 text-green-400 cursor-not-allowed"
                : "bg-green-900 text-white hover:bg-green-800"
            }`}
          >
            Bayar & Cetak Struk
          </button>
        </div>
      </div>
    </div>
  );
}
