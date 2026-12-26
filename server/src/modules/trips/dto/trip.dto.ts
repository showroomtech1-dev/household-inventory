import type { Unit } from "../../../shared/domain/units";

export interface TripRecord {
  id: string;
  householdId: string;
  marketId: string;
  marketName: string;
  shoppedOn: string;
  currency: string;
  notes: string | null;
}
export interface TripItemRecord {
  id: string;
  tripId: string;
  itemId: string;
  itemName: string;
  description: string | null;
  quantity: number;
  unit: Unit;
  totalPrice: number | null;
  voidedAt: Date | null;
  stockedAt: Date | null;
}
export interface TripListDTO {
  id: string;
  marketId: string;
  marketName: string;
  shoppedOn: string;
  itemCount: number;
  total: number;
  unpricedCount: number;
  /** Bought but not yet confirmed as brought home. */
  awaitingStock: number;
  itemNames: string[];
  notes: string | null;
}
export interface TripItemDTO {
  id: string;
  itemId: string;
  name: string;
  description: string | null;
  quantity: number;
  unit: Unit;
  unitPrice: number | null;
  totalPrice: number | null;
  original: { quantity: number; unit: Unit; totalPrice: number | null } | null;
  voidedAt: Date | null;
  stockedAt: Date | null;
  /** The unit this item is kept in at home, when it is tracked. */
  stockUnit: Unit | null;
}
export interface TripCorrectionDTO {
  id: string;
  itemName: string | null;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
  reason: string | null;
  createdAt: Date;
}
export interface TripDTO extends Omit<TripListDTO, "itemNames"> {
  listId: string | null;
  listName: string | null;
  currency: string;
  items: TripItemDTO[];
  corrections: TripCorrectionDTO[];
}
export interface NewTripLine {
  itemId: string;
  itemName: string;
  description?: string | null;
  quantity: number;
  unit: Unit;
  totalPrice: number | null;
}
