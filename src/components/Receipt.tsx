"use client";

import { formatRupiah } from "@/data/menu";

type CartItemType = {
  id: string;
  menuItemId: string;
  name: string;
  category: string;
  size: "R" | "L";
  basePrice: number;
  toppings: string[];
  toppingPrice: number;
  quantity: number;
  sugar?: string;
  ice?: string;
  notes?: string;
  total: number;
  toppingNames?: string[];
};

interface ReceiptProps {
  items: CartItemType[];
  subtotal: number;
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

const TOPPING_LABELS: Record<string, string> = {
  bubble: "Original Bubble",
  "egg-pudding": "Egg Pudding",
  "grass-jelly": "Grass Jelly",
  "rainbow-jelly": "Rainbow Jelly",
  "popping-pearls": "Popping Pearls",
  redbean: "Redbean",
};

function padRight(str: string, len: number): string {
  return str + " ".repeat(Math.max(0, len - str.length));
}
function padLeft(str: string, len: number): string {
  return " ".repeat(Math.max(0, len - str.length)) + str;
}

export default function Receipt({
  items,
  subtotal,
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
  const now = typeof window !== "undefined" ? new Date() : null;
  const dateStr = now
    ? now.toLocaleDateString("id-ID", {
        weekday: "short",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      })
    : "";
  const timeStr = now
    ? now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
    : "";

  const money = (n: number) =>
    formatRupiah(n).replace("Rp", "").replace(/\./g, ".");

  const lines: string[] = [];
  lines.push("================================");
  lines.push("      M - TEA FOR EVERY MOOD     ");
  lines.push("================================");
  lines.push("Telp : +62 0123 4567 890        ");
  lines.push("--------------------------------");
  lines.push(`No.     : ${transactionId}`);
  lines.push(`Tanggal : ${dateStr} ${timeStr}`);
  lines.push(`Mode    : ${orderMode}`);
  if (customerName) lines.push(`Pelanggan: ${customerName}`);
  if (customerPhone) lines.push(`No. Telp : ${customerPhone}`);
  lines.push("--------------------------------");
  lines.push("ITEM                    QTY  TOTAL");
  lines.push("--------------------------------");

  items.forEach((item) => {
    const name = item.name.length > 20 ? item.name.slice(0, 20) : item.name;
    const itemName = `${name} (${item.size === "L" ? "L" : "R"})`;
    lines.push(
      padRight(itemName, 22) +
        padRight(String(item.quantity), 4) +
        padLeft(money(item.total), 6)
    );
    if (item.toppings.length > 0) {
      const names = item.toppingNames?.length
        ? item.toppingNames.join(", ")
        : item.toppings.map((t) => TOPPING_LABELS[t] || t).join(", ");
      lines.push("  + " + names);
    }
    if (item.sugar || item.ice || item.notes) {
      const note = [
        item.sugar ? `Gula:${item.sugar}` : "",
        item.ice ? `Es:${item.ice}` : "",
        item.notes ? `Catatan:${item.notes}` : "",
      ]
        .filter(Boolean)
        .join(" | ");
      lines.push("  " + note);
    }
  });

  lines.push("--------------------------------");
  lines.push(padRight("Subtotal", 22) + padLeft(money(subtotal), 10));
  lines.push(padRight("PPN 11%", 22) + padLeft(money(ppnAmount), 10));
  lines.push(padRight("Net (sebelum pajak)", 22) + padLeft(money(netAmount), 10));
  lines.push("=================================");
  lines.push(padRight("TOTAL BAYAR", 22) + padLeft(money(grandTotal), 10));
  lines.push("=================================");

  if (paymentMethod === "Tunai") {
    lines.push(padRight("TUNAI", 22) + padLeft(money(cashAmount), 10));
    lines.push(padRight("KEMBALIAN", 22) + padLeft(money(change), 10));
  } else {
    lines.push(padRight(`BAYAR: ${paymentMethod}`, 22) + padLeft(money(grandTotal), 10));
  }
  lines.push("--------------------------------");
  lines.push("   Terima kasih telah berkunjung!");
  lines.push("   M - Tea For Every Mood");
  lines.push("================================");

  const handlePrint = () => {
    const printWindow = window.open("", "_blank", "width=350,height=600");
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Struk Pembelian</title>
          <style>
            @page { size: 80mm auto; margin: 0; }
            * { box-sizing: border-box; }
            body { font-family: 'Courier New', Courier, monospace; font-size: 11px; line-height: 1.2; margin: 0; padding: 0; width: 80mm; color: #000; background: #fff; }
            pre { white-space: pre-wrap; font-family: 'Courier New', Courier, monospace; font-size: 11px; margin: 0; padding: 4px; page-break-inside: avoid; }
            @media print { body { -webkit-print-color-adjust: exact; } }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <pre>${lines.join("\n")}</pre>
        </body>
      </html>
    `);
    printWindow.document.close();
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

        <div className="flex gap-2 border-t border-slate-100 bg-white p-4">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Selesai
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
      </div>
    </div>
  );
}