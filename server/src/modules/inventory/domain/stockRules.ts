import type { StockStatus } from "../dto/inventory.dto";

/** The three statuses, decided in one place. */
export function stockStatus(quantity: number, minQuantity: number | null, flaggedLow: boolean): StockStatus {
  if (quantity <= 0) return "finished";
  return flaggedLow || (minQuantity !== null && quantity <= minQuantity) ? "running_low" : "in_stock";
}

/**
 * Notify only when stock gets worse. Staying low, or being topped up from finished to low, is not a new event,
 * which is what keeps one stock event to one notification.
 */
const SEVERITY: Record<StockStatus, number> = { in_stock: 0, running_low: 1, finished: 2 };
export const worsened = (before: StockStatus | null, after: StockStatus): boolean => SEVERITY[after] > (before ? SEVERITY[before] : 0);
