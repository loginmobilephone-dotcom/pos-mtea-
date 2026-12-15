export type ReportTx = {
  id: string;
  payment_method: string;
  order_mode?: string;
  subtotal?: number;
  discount_amount?: number;
  grand_total: number;
  ppn_amount: number;
  net_amount: number;
  created_at: string;
  cashier_name?: string;
  is_voided?: number;
};

type Breakdown = Record<string, { count: number; total: number }>;

const nf = new Intl.NumberFormat("id-ID");

function money(n: number): string {
  return nf.format(Math.round(n));
}

function padRight(str: string, len: number): string {
  return str + " ".repeat(Math.max(0, len - str.length));
}
function padLeft(str: string, len: number): string {
  return " ".repeat(Math.max(0, len - str.length)) + str;
}

export function buildSalesReportLines(opts: {
  storeName: string;
  title: string;
  periodLabel: string;
  transactions: ReportTx[];
  itemsSold?: { name: string; qty: number; total: number }[];
  openingCash?: number;
  closingCash?: number;
  expectedCash?: number;
  difference?: number;
  cashier?: string;
}): string[] {
  const {
    storeName,
    title,
    periodLabel,
    transactions,
    itemsSold,
    openingCash,
    closingCash,
    expectedCash,
    difference,
    cashier,
  } = opts;

  const active = transactions.filter((t) => !t.is_voided);
  const voided = transactions.filter((t) => t.is_voided);

  const revenue = active.reduce((s, t) => s + t.grand_total, 0);
  const discount = active.reduce((s, t) => s + (t.discount_amount || 0), 0);
  const ppn = active.reduce((s, t) => s + t.ppn_amount, 0);
  const net = active.reduce((s, t) => s + t.net_amount, 0);
  const avg = active.length > 0 ? Math.round(revenue / active.length) : 0;

  const breakdown: Breakdown = {};
  for (const t of active) {
    const key = t.payment_method || "-";
    if (!breakdown[key]) breakdown[key] = { count: 0, total: 0 };
    breakdown[key].count += 1;
    breakdown[key].total += t.grand_total;
  }

  const printedAt = new Date().toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const L: string[] = [];
  const line = "================================";
  const dash = "--------------------------------";

  L.push(line);
  L.push(center(storeName.toUpperCase().slice(0, 32), 32));
  L.push(line);
  L.push(center(title, 32));
  L.push(center(periodLabel, 32));
  L.push(dash);
  L.push(`Dicetak : ${printedAt}`);
  if (cashier) L.push(`Kasir   : ${cashier}`);
  L.push(dash);

  if (typeof openingCash === "number") {
    L.push(row("Kas Awal", money(openingCash)));
    if (typeof closingCash === "number") {
      L.push(row("Kas Akhir", money(closingCash)));
    }
    if (typeof expectedCash === "number") {
      L.push(row("Kas Seharusnya", money(expectedCash)));
    }
    if (typeof difference === "number") {
      L.push(
        row("Selisih", `${difference >= 0 ? "+" : "-"}${money(Math.abs(difference))}`)
      );
    }
    L.push(dash);
  }

  L.push(row("Jml Transaksi", String(active.length)));
  L.push(row("Omzet", money(revenue)));
  if (discount > 0) L.push(row("Diskon Promo", "-" + money(discount)));
  L.push(row("PPN (termasuk)", money(ppn)));
  L.push(row("Omzet Bersih", money(net)));
  L.push(row("Rata-rata", money(avg)));
  L.push(dash);

  L.push("RINCIAN PEMBAYARAN");
  const methods = Object.keys(breakdown);
  if (methods.length === 0) {
    L.push("  (belum ada transaksi)");
  } else {
    for (const m of methods) {
      L.push(row(`${m} (${breakdown[m].count})`, money(breakdown[m].total)));
    }
  }
  L.push(dash);

  L.push("PENJUALAN PER MENU");
  L.push(padRight("MENU", 18) + padLeft("QTY", 4) + padLeft("TOTAL", 10));
  if (!itemsSold || itemsSold.length === 0) {
    L.push("  (belum ada penjualan)");
  } else {
    for (const it of itemsSold) {
      const name = it.name.length > 18 ? it.name.slice(0, 18) : it.name;
      L.push(
        padRight(name, 18) + padLeft(String(it.qty), 4) + padLeft(money(it.total), 10)
      );
    }
  }
  L.push(dash);

  L.push("DAFTAR TRANSAKSI");
  L.push(padRight("WAKTU  ID", 20) + padLeft("TOTAL", 12));
  if (active.length === 0) {
    L.push("  (belum ada transaksi)");
  } else {
    for (const t of active) {
      const time = new Date(t.created_at).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const id = "#" + t.id.slice(-6);
      L.push(padRight(`${time} ${id}`, 20) + padLeft(money(t.grand_total), 12));
    }
  }
  L.push(dash);

  if (voided.length > 0) {
    L.push(row("Dibatalkan", `${voided.length} transaksi`));
    L.push(dash);
  }

  L.push(line);
  L.push(padRight("TOTAL OMZET", 20) + padLeft(money(revenue), 12));
  L.push(line);
  L.push("");
  L.push(center("Terima kasih", 32));
  L.push("");

  return L;
}

function center(str: string, width: number): string {
  const left = Math.max(0, Math.floor((width - str.length) / 2));
  return " ".repeat(left) + str;
}

function row(label: string, value: string): string {
  return padRight(label, 20) + padLeft(value, 12);
}