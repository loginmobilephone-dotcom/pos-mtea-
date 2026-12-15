export type PromoId = "none" | "disc5" | "disc10" | "bogo" | "b2g1";

export type Promo = {
  id: PromoId;
  label: string;
  short: string;
};

export const PROMOS: Promo[] = [
  { id: "none", label: "Tanpa Promo", short: "—" },
  { id: "disc5", label: "Diskon 5%", short: "-5%" },
  { id: "disc10", label: "Diskon 10%", short: "-10%" },
  { id: "bogo", label: "Beli 1 Gratis 1", short: "1+1" },
  { id: "b2g1", label: "Beli 2 Gratis 1", short: "2+1" },
];

// Number of paid+free units per free unit: 2 = buy 1 get 1, 3 = buy 2 get 1.
export const PROMO_UNITS: Record<PromoId, number> = {
  none: 0,
  disc5: 0,
  disc10: 0,
  bogo: 2,
  b2g1: 3,
};

// Percentage discount rate per promo (0 for non-percentage promos).
export const PROMO_RATE: Record<PromoId, number> = {
  none: 0,
  disc5: 0.05,
  disc10: 0.1,
  bogo: 0,
  b2g1: 0,
};

export function normalizePromo(value: unknown): PromoId {
  return value === "disc5" ||
    value === "disc10" ||
    value === "bogo" ||
    value === "b2g1"
    ? (value as PromoId)
    : "none";
}

export function getPromoLabel(promo: PromoId): string {
  return PROMOS.find((p) => p.id === promo)?.label ?? "Tanpa Promo";
}

export function getPromoShort(promo: PromoId): string {
  return PROMOS.find((p) => p.id === promo)?.short ?? "—";
}

export type PromoItem = {
  menuItemId: string;
  basePrice: number;
  toppingPrice: number;
  quantity: number;
  promoType?: PromoId;
};

// Each cart line carries its own promo. Percentage promos (disc5/disc10)
// discount the line total. Buy-N-Get-1 promos group units of one menu and
// make the cheapest cup free every PROMO_UNITS units.
export function calculateMenuPromoDiscount(items: PromoItem[]): number {
  let discount = 0;

  // Percentage discounts first.
  for (const item of items) {
    const promo = normalizePromo(item.promoType);
    const rate = PROMO_RATE[promo];
    if (rate <= 0) continue;
    const unitPrice = item.basePrice + item.toppingPrice;
    discount += unitPrice * item.quantity * rate;
  }

  // Buy-N-Get-1 promos are handled as separate free cart lines (price 0),
  // so they no longer produce a discount here.
  return Math.round(discount);
}
