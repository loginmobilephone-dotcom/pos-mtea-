"use client";

import { formatRupiah } from "@/data/menu";
import {
  buildReceiptLines,
  buildStickerLabels,
  PrintItem,
} from "@/lib/receipt-lines";
import { openPrintWindow, printReceiptInWindow, printStickersInWindow } from "@/lib/print";

type CartItemType = PrintItem & {
  id: string;
  menuItemId: string;
  category: string;
  basePrice: number;
  toppingPrice: number;
};

interface ReceiptProps {
  items: CartItemType[];
  subtotal: number;
  discount?: number;
  ppnAmount: number;
  netAmount: number;
  grandTotal: number;
  orderMode: string;
  paymentMethod: string;
  cashAmount: number;
  change: number;
  transactionId: string;
  customerName?: string;
  customerPhone?: string;
  onClose: () => void;
}

export default function Receipt({
  items,
  subtotal,
  discount = 0,
  ppnAmount,
  netAmount,
  grandTotal,
  orderMode,
  paymentMethod,
  cashAmount,
  change,
  transactionId,
  customerName,
  customerPhone,
  onClose,
}: ReceiptProps) {
  const printData = {
    transactionId,
    date: new Date(),
    orderMode,
    customerName,
    customerPhone,
    items,
    subtotal,
    discount,
    ppnAmount,
    netAmount,
    grandTotal,
    paymentMethod,
    cashAmount,
    change,
  };

  const lines = buildReceiptLines(printData);
  const stickerLabels = buildStickerLabels(printData);

  const handlePrintStickers = () => {
    const win = openPrintWindow({
      width: 400,
      height: 360,
      name: "mtea_sticker",
    });
    printStickersInWindow(win, "Label Gelas", stickerLabels);
  };

  const handlePrint = () => {
    const win = openPrintWindow({
      width: 380,
      height: 640,
      name: "mtea_receipt",
    });
    printReceiptInWindow(win, "Struk Pembelian", lines);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 animate-fade-in bg-slate-900/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative flex max-h-[92vh] w-full max-w-sm flex-col overflow-hidden rounded-2xl bg-white shadow-2xl animate-scale-in">
        <div className="flex items-center gap-2 border-b border-slate-100 bg-green-50/70 px-5 py-3.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green-700 text-sm font-bold text-white">
            ✓
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900">
              Pembayaran Berhasil
            </p>
            <p className="text-[11px] text-slate-500">
              {formatRupiah(grandTotal)} · {paymentMethod}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="ml-auto rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-slate-700"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-slate-100 p-4">
          <div className="mx-auto w-full max-w-[300px] rounded-md bg-white p-3 font-mono text-[11px] leading-tight text-slate-900 shadow-sm">
            <pre className="whitespace-pre-wrap font-mono">{lines.join("\n")}</pre>
          </div>
        </div>

        <div className="space-y-2 border-t border-slate-100 bg-white p-4">
          <p className="text-center text-[11px] text-slate-500">
            Label gelas ke printer stiker, struk ke printer thermal.
          </p>
          <div className="flex gap-2">
            <button
              onClick={handlePrintStickers}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-green-900/20 bg-white py-2.5 text-sm font-semibold text-green-800 transition hover:bg-green-50"
            >
              <span aria-hidden>🏷️</span>
              Cetak Label ({stickerLabels.length})
            </button>
            <button
              onClick={handlePrint}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-green-900 py-2.5 text-sm font-semibold text-white shadow-sm shadow-green-900/20 transition hover:bg-green-800"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <path d="M6 14h12v8H6z" />
              </svg>
              Cetak Struk
            </button>
          </div>
          <button
            onClick={onClose}
            className="w-full rounded-xl border border-slate-200 bg-white py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
