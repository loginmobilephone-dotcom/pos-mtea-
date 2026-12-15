import { formatRupiah, SHOP_NAME } from "@/data/menu";

export type PrintItem = {
  name: string;
  size: "R" | "L" | string;
  toppings?: string[];
  toppingNames?: string[];
  sugar?: string;
  ice?: string;
  notes?: string;
  quantity: number;
  total: number;
};

export type PrintData = {
  transactionId: string;
  date: Date;
  orderMode: string;
  customerName?: string;
  customerPhone?: string;
  items: PrintItem[];
  subtotal: number;
  discount?: number;
  ppnAmount: number;
  netAmount: number;
  grandTotal: number;
  paymentMethod: string;
  cashAmount: number;
  change: number;
};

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

function money(n: number) {
  return formatRupiah(n).replace("Rp", "").replace(/\./g, ".");
}

function toppingNames(item: PrintItem): string[] {
  return item.toppingNames?.length
    ? item.toppingNames
    : (item.toppings || []).map((t) => TOPPING_LABELS[t] || t);
}

export function formatPrintDate(date: Date) {
  const dateStr = date.toLocaleDateString("id-ID", {
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const timeStr = date.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return { dateStr, timeStr };
}

/** Full receipt for the 80mm thermal printer. */
export function buildReceiptLines(d: PrintData): string[] {
  const { dateStr, timeStr } = formatPrintDate(d.date);
  const lines: string[] = [];

  lines.push("================================");
  lines.push("      M - TEA FOR EVERY MOOD     ");
  lines.push("================================");
  lines.push("Telp : +62 0123 4567 890        ");
  lines.push("--------------------------------");
  lines.push(`No.     : ${d.transactionId}`);
  lines.push(`Tanggal : ${dateStr} ${timeStr}`);
  lines.push(`Mode    : ${d.orderMode}`);
  if (d.customerName) lines.push(`Pelanggan: ${d.customerName}`);
  if (d.customerPhone) lines.push(`No. Telp : ${d.customerPhone}`);
  lines.push("--------------------------------");
  lines.push("ITEM                    QTY  TOTAL");
  lines.push("--------------------------------");

  d.items.forEach((item) => {
    const name = item.name.length > 20 ? item.name.slice(0, 20) : item.name;
    const itemName = `${name} (${item.size === "L" ? "L" : "R"})`;
    lines.push(
      padRight(itemName, 22) +
        padRight(String(item.quantity), 4) +
        padLeft(money(item.total), 6)
    );
    const tops = toppingNames(item);
    if (tops.length > 0) {
      lines.push("  + " + tops.join(", "));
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
  lines.push(padRight("Subtotal", 22) + padLeft(money(d.subtotal), 10));
  if ((d.discount || 0) > 0) {
    lines.push(padRight("Diskon Promo", 22) + "-" + padLeft(money(d.discount!), 9));
  }
  lines.push(padRight("PPN 11%", 22) + padLeft(money(d.ppnAmount), 10));
  lines.push(padRight("Net (sebelum pajak)", 22) + padLeft(money(d.netAmount), 10));
  lines.push("=================================");
  lines.push(padRight("TOTAL BAYAR", 22) + padLeft(money(d.grandTotal), 10));
  lines.push("=================================");

  if (d.paymentMethod === "Tunai") {
    lines.push(padRight("TUNAI", 22) + padLeft(money(d.cashAmount), 10));
    lines.push(padRight("KEMBALIAN", 22) + padLeft(money(d.change), 10));
  } else {
    lines.push(padRight(`BAYAR: ${d.paymentMethod}`, 22) + padLeft(money(d.grandTotal), 10));
  }
  lines.push("--------------------------------");
  lines.push("   Terima kasih telah berkunjung!");
  lines.push("   M - Tea For Every Mood");
  lines.push("=================================");

  return lines;
}

/**
 * One sticker per cup (quantity 2 = 2 stickers), for the sticker printer.
 */
export function buildStickerLabels(d: PrintData): string[] {
  const { dateStr, timeStr } = formatPrintDate(d.date);
  const shortId = d.transactionId.replace(/^txn_/, "").slice(-8);
  const totalCups = d.items.reduce(
    (sum, item) => sum + Math.max(1, item.quantity),
    0
  );

  const labels: string[] = [];
  let cup = 0;

  d.items.forEach((item) => {
    const tops = toppingNames(item);
    for (let i = 0; i < Math.max(1, item.quantity); i++) {
      cup += 1;
      const lines: string[] = [];
      lines.push(SHOP_NAME.toUpperCase());
      lines.push(`${item.name} (${item.size === "L" ? "L" : "R"})`);
      if (tops.length > 0) lines.push("+ " + tops.join(", "));
      const note = [
        item.sugar ? `Gula:${item.sugar}` : "",
        item.ice ? `Es:${item.ice}` : "",
      ]
        .filter(Boolean)
        .join(" ");
      if (note) lines.push(note);
      if (item.notes) lines.push(`Catatan: ${item.notes}`);
      if (d.customerName) lines.push(d.customerName);
      lines.push(`#${shortId} ${d.orderMode} ${cup}/${totalCups}`);
      lines.push(`${dateStr} ${timeStr}`);
      labels.push(lines.join("\n"));
    }
  });

  return labels;
}
