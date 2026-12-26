import type { Unit } from "../../../shared/domain/units";
import type { LastPurchase } from "../../catalogue/dto/catalogue.dto";

export const STOCK_STATUSES = ["in_stock", "running_low", "finished"] as const;
export type StockStatus = (typeof STOCK_STATUSES)[number];
export type StockEvent = "initial" | "restock" | "purchase" | "use" | "adjust" | "flag_low" | "finish" | "remove";

export interface InventoryRecord {
  id: string;
  householdId: string;
  itemId: string;
  quantity: number;
  unit: Unit;
  minQuantity: number | null;
  status: StockStatus;
  flaggedLow: boolean;
  statusSince: Date;
  note: string | null;
}
export interface InventoryDTO {
  id: string;
  itemId: string;
  name: string;
  categoryId: string | null;
  categoryName: string | null;
  quantity: number;
  unit: Unit;
  minQuantity: number | null;
  status: StockStatus;
  flaggedLow: boolean;
  statusSince: Date;
  lastRestockedAt: Date | null;
  note: string | null;
  onList: boolean;
  lastPurchase: LastPurchase | null;
}
export interface InventorySummary {
  total: number;
  inStock: number;
  runningLow: number;
  finished: number;
}
export interface StockTransactionDTO {
  id: string;
  kind: StockEvent;
  quantityChange: number;
  quantityAfter: number;
  unit: Unit;
  statusAfter: StockStatus;
  note: string | null;
  tripId: string | null;
  marketName: string | null;
  createdAt: Date;
}
