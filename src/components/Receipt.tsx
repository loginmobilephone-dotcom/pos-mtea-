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
    ? now.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const lines: string[] = [];
  lines.push("================================");
  lines.push("   M       M   M       M        ");
  lines.push("   MM     MM   MM     MM        ");
  lines.push("   M M   M M   M M   M M        ");
  lines.push("   M  M M  M   M  M M  M        ");
  lines.push("   M   M   M   M   M   M        ");
  lines.push("================================");
  lines.push("       TEA FOR EVERY MOOD       ");
  lines.push("================================");
  lines.push("Telp : +62 0123 4567 890        ");
  lines.push("--------------------------------");
  lines.push(`Transaksi: ${transactionId}`);
  lines.push(`Tanggal  : ${dateStr} ${timeStr}`);
  lines.push(`Mode     : ${orderMode}`);
  lines.push("--------------------------------");
  lines.push("ITEM                    QTY  TOTAL");
  lines.push("--------------------------------");

  items.forEach((item) => {
    const name = item.name.length > 20 ? item.name.slice(0, 20) : item.name;
    const sizeLabel = item.size === "L" ? "L" : "R";
    const itemName = `${name} (${sizeLabel})`;
    const qtyStr = item.quantity.toString();
    const priceStr = formatRupiah(item.total).replace("Rp", "").replace(/\./g, ".");
    lines.push(padRight(itemName, 22) + padRight(qtyStr, 4) + padLeft(priceStr, 6));
    if (item.toppings.length > 0) {
      const toppingNames = item.toppingNames?.length
        ? item.toppingNames.join(", ")
        : item.toppings.map((t) => TOPPING_LABELS[t] || t).join(", ");
      lines.push("  Topping: " + toppingNames);
    }
    if (item.sugar || item.ice || item.notes) {
      const note = [item.sugar ? `Gula:${item.sugar}` : "", item.ice ? `Es:${item.ice}` : "", item.notes ? `Catatan:${item.notes}` : ""].filter(Boolean).join(" | ");
      lines.push("  " + note);
    }
  });

  lines.push("--------------------------------");
  lines.push(padRight("Subtotal", 22) + padLeft(formatRupiah(subtotal).replace("Rp", "").replace(/\./g, "."), 10));
  lines.push(padRight("PPN 11%", 22) + padLeft(formatRupiah(ppnAmount).replace("Rp", "").replace(/\./g, "."), 10));
  lines.push(padRight("Net (Sebelum Pajak)", 22) + padLeft(formatRupiah(netAmount).replace("Rp", "").replace(/\./g, "."), 10));
  lines.push("=================================");
  lines.push(padRight("TOTAL BAYAR", 22) + padLeft(formatRupiah(grandTotal).replace("Rp", "").replace(/\./g, "."), 10));
  lines.push("=================================");

  if (paymentMethod === "Tunai") {
    lines.push(padRight("TUNAI", 22) + padLeft(formatRupiah(cashAmount).replace("Rp", "").replace(/\./g, "."), 10));
    lines.push(padRight("KEMBALIAN", 22) + padLeft(formatRupiah(change).replace("Rp", "").replace(/\./g, "."), 10));
    lines.push("--------------------------------");
  } else {
    lines.push(padRight(`BAYAR: ${paymentMethod}`, 22) + padLeft(formatRupiah(grandTotal).replace("Rp", "").replace(/\./g, "."), 10));
    lines.push("--------------------------------");
  }

  lines.push("  Terima kasih telah berkunjung!");
  lines.push("  M - Tea For Every Mood");
  lines.push("================================");
  lines.push("");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="bg-white border border-gray-300 w-[340px] max-w-full p-3 font-[Courier_New,Courier,monospace] text-sm leading-tight text-gray-900 relative overflow-y-auto max-h-[90vh]">
        <button
          onClick={onClose}
          className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 text-sm"
        >
          Tutup
        </button>
        <div className="whitespace-pre-line text-[12px]">
          {lines.join("\n")}
        </div>

        <div className="mt-4 border-t border-gray-300 pt-3 flex gap-2">
          <button
            onClick={() => {
              const printWindow = window.open("", "_blank", "width=350,height=600");
              if (printWindow) {
                printWindow.document.write(`
                  <!DOCTYPE html>
                  <html>
                    <head>
                      <title>Struk Pembelian</title>
                      <style>
                        @page { size: 80mm auto; margin: 0; }
                        * { box-sizing: border-box; }
                        body { font-family: 'Courier New', Courier, monospace; font-size: 11px; line-height: 1.1; margin: 0; padding: 0; width: 80mm; color: #000; background: #fff; }
                        .logo { text-align: center; margin: 4px 0; }
                        .logo img { max-width: 60mm; max-height: 40mm; display: block; margin: 0 auto; }
                        .logo-fallback { border: 1px solid #000; padding: 8px; font-weight: bold; font-size: 14px; display: inline-block; }
                        pre { white-space: pre-wrap; font-family: 'Courier New', Courier, monospace; font-size: 11px; margin: 0; padding: 0; page-break-inside: avoid; orphans: 1; widows: 1; }
                        @media print {
                          body { -webkit-print-color-adjust: exact; }
                          .no-print { display: none !important; }
                        }
                      </style>
                    </head>
                    <body onload="window.print(); window.close();">
                      <div class="logo">
                        <img src="/logo.png" alt="Logo M" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline-block';" />
                        <span class="logo-fallback" style="display:none;">M</span>
                      </div>
                      <pre>${lines.join("\n")}</pre>
                    </body>
                  </html>
                `);
                printWindow.document.close();
              }
            }}
            className="flex-1 py-2 rounded border border-gray-300 bg-gray-50 text-gray-700 font-medium text-xs hover:bg-gray-100"
          >
            Cetak Struk
          </button>
          <button
            onClick={onClose}
            className="flex-1 py-2 rounded border border-gray-300 bg-white text-gray-700 font-medium text-xs hover:bg-gray-50"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
