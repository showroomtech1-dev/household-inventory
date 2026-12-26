import type { Unit } from "../../../shared/domain/units";

export interface CategoryDTO {
  id: string;
  name: string;
  custom: boolean;
  itemCount: number;
}
export interface ItemRecord {
  id: string;
  name: string;
  categoryId: string | null;
  defaultUnit: Unit;
}
/** An item as named by a form: by id, or by name when it may be new. */
export interface ItemRef {
  itemId?: string;
  name?: string;
  categoryId?: string | null;
  unit: Unit;
}
export const RATINGS = ["good", "okay", "bad"] as const;
export type Rating = (typeof RATINGS)[number];
/** How an item turned out the last time someone said so, which may be before the last purchase. */
export interface LastReview {
  rating: Rating;
  note: string | null;
  marketName: string;
  purchasedOn: string;
}
export interface LastPurchase {
  quantity: number;
  unit: Unit;
  totalPrice: number | null;
  marketId: string;
  marketName: string;
  purchasedOn: string;
}
export interface ItemListDTO extends ItemRecord {
  categoryName: string | null;
  stock: { inventoryId: string; quantity: number; unit: Unit; status: string } | null;
  lastPurchase: LastPurchase | null;
}
