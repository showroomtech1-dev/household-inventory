import type { Unit } from "../../../shared/domain/units";
import type { LastPurchase, LastReview } from "../../catalogue/dto/catalogue.dto";
import type { StockStatus } from "../../inventory/dto/inventory.dto";

export const PRIORITIES = ["low", "normal", "high"] as const;
export type Priority = (typeof PRIORITIES)[number];
export const SOURCES = ["manual", "meal", "inventory", "suggestion", "history"] as const;
export type Source = (typeof SOURCES)[number];
export type ListStatus = "active" | "completed";

export interface ListRecord {
  id: string;
  householdId: string;
  marketId: string | null;
  name: string;
  status: ListStatus;
  plannedFor: string | null;
  notes: string | null;
}
export interface ListSummaryDTO {
  id: string;
  name: string;
  status: ListStatus;
  plannedFor: string | null;
  notes: string | null;
  marketId: string | null;
  marketName: string | null;
  itemCount: number;
  purchasedCount: number;
  /** Sum of the prices entered so far. */
  spent: number;
  tripId: string | null;
  createdAt: Date;
  completedAt: Date | null;
}
export interface ListItemDTO {
  id: string;
  itemId: string;
  name: string;
  categoryId: string | null;
  categoryName: string | null;
  quantity: number;
  unit: Unit;
  priority: Priority;
  source: Source;
  note: string | null;
  purchasedAt: Date | null;
  purchasedQuantity: number | null;
  purchasedUnit: Unit | null;
  totalPrice: number | null;
  createdAt: Date;
  stock: { inventoryId: string; quantity: number; unit: Unit; status: StockStatus } | null;
  lastPurchase: LastPurchase | null;
  lastReview: LastReview | null;
}
export interface ListDTO extends ListSummaryDTO {
  items: ListItemDTO[];
}
export interface AddItemsResult {
  listId: string;
  added: number;
  merged: number;
  /** Already on the list, so left alone. */
  skipped: number;
}
