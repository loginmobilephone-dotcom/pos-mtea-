export type ShiftSummary = {
  count: number;
  revenue: number;
  ppn: number;
  net: number;
  cashSales: number;
  nonCashSales: number;
  voidedCount: number;
};

export type Shift = {
  id: string;
  openedAt: string;
  openedBy: string;
  openingCash: number;
  closedAt?: string;
  closedBy?: string;
  closingCash?: number;
  expectedCash?: number;
  difference?: number;
  note?: string;
  summary: ShiftSummary;
};

type LocalTx = {
  id: string;
  grand_total: number;
  ppn_amount: number;
  net_amount: number;
  payment_method: string;
  order_mode?: string;
  cashier_name?: string;
  is_voided?: number;
  created_at: string;
  items?: Array<{
    menu_item_name?: string;
    name?: string;
    quantity: number;
    total: number;
  }>;
};

const OPEN_KEY = "mtea_pos_shift_open";
const HISTORY_KEY = "mtea_pos_shift_history";
const TX_KEY = "mtea_pos_transactions";
const EVENT = "mtea-shift-change";

function isBrowser() {
  return typeof window !== "undefined";
}

export function notifyShiftChange() {
  if (isBrowser()) window.dispatchEvent(new Event(EVENT));
}

export function getOpenShift(): Shift | null {
  if (!isBrowser()) return null;
  try {
    const raw = localStorage.getItem(OPEN_KEY);
    return raw ? (JSON.parse(raw) as Shift) : null;
  } catch {
    return null;
  }
}

export function getShiftHistory(): Shift[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as Shift[]) : [];
  } catch {
    return [];
  }
}

function getLocalTransactions(): LocalTx[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(TX_KEY);
    return raw ? (JSON.parse(raw) as LocalTx[]) : [];
  } catch {
    return [];
  }
}

export function getTransactionsInWindow(
  fromISO: string,
  toISO?: string
): LocalTx[] {
  const from = new Date(fromISO).getTime();
  const to = toISO ? new Date(toISO).getTime() : Date.now();
  return getLocalTransactions().filter((t) => {
    const ts = new Date(t.created_at).getTime();
    return ts >= from && ts <= to;
  });
}

export function computeSummary(fromISO: string, toISO?: string): ShiftSummary {
  const from = new Date(fromISO).getTime();
  const to = toISO ? new Date(toISO).getTime() : Date.now();
  const inWindow = getLocalTransactions().filter((t) => {
    const ts = new Date(t.created_at).getTime();
    return ts >= from && ts <= to;
  });

  const active = inWindow.filter((t) => !t.is_voided);
  const voided = inWindow.filter((t) => t.is_voided);

  let cashSales = 0;
  let nonCashSales = 0;
  for (const t of active) {
    if (t.payment_method === "Tunai") cashSales += t.grand_total;
    else nonCashSales += t.grand_total;
  }

  return {
    count: active.length,
    revenue: active.reduce((s, t) => s + t.grand_total, 0),
    ppn: active.reduce((s, t) => s + t.ppn_amount, 0),
    net: active.reduce((s, t) => s + t.net_amount, 0),
    cashSales,
    nonCashSales,
    voidedCount: voided.length,
  };
}

export function openShift(openedBy: string, openingCash: number): Shift {
  const shift: Shift = {
    id: "shift_" + Date.now(),
    openedAt: new Date().toISOString(),
    openedBy,
    openingCash: openingCash || 0,
    summary: {
      count: 0,
      revenue: 0,
      ppn: 0,
      net: 0,
      cashSales: 0,
      nonCashSales: 0,
      voidedCount: 0,
    },
  };
  if (isBrowser()) {
    localStorage.setItem(OPEN_KEY, JSON.stringify(shift));
    notifyShiftChange();
  }
  return shift;
}

export function closeShift(params: {
  closedBy: string;
  closingCash: number;
  note?: string;
}): Shift | null {
  const current = getOpenShift();
  if (!current) return null;

  const closedAt = new Date().toISOString();
  const summary = computeSummary(current.openedAt, closedAt);
  const expectedCash = (current.openingCash || 0) + summary.cashSales;

  const closed: Shift = {
    ...current,
    closedAt,
    closedBy: params.closedBy,
    closingCash: params.closingCash,
    expectedCash,
    difference: (params.closingCash || 0) - expectedCash,
    note: params.note || "",
    summary,
  };

  if (isBrowser()) {
    const history = getShiftHistory();
    localStorage.setItem(HISTORY_KEY, JSON.stringify([closed, ...history]));
    localStorage.removeItem(OPEN_KEY);
    notifyShiftChange();
  }
  return closed;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}