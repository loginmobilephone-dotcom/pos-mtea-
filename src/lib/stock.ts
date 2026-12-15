export const DEFAULT_LOW_STOCK_THRESHOLD = 5;

/** Empty or invalid input means stock is not tracked. */
export function normalizeStock(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Math.trunc(Number(value));
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

export function normalizeLowStockThreshold(value: unknown): number {
  const n = Math.trunc(Number(value));
  if (!Number.isFinite(n) || n < 0) return DEFAULT_LOW_STOCK_THRESHOLD;
  return n;
}

export function isLowStock(
  stock: number | null | undefined,
  threshold?: number | null
): boolean {
  const limit = threshold ?? DEFAULT_LOW_STOCK_THRESHOLD;
  return stock !== null && stock !== undefined && stock > 0 && stock <= limit;
}

export function isOutOfStock(stock: number | null | undefined): boolean {
  return stock !== null && stock !== undefined && stock <= 0;
}
