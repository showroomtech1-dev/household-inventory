import type { Unit } from "../../../shared/domain/units";
import type { Rating } from "../../catalogue/dto/catalogue.dto";
import type { PriceChange } from "../../prices/dto/price.dto";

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
  /** Items someone has said something about. */
  reviewedCount: number;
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
  /** The small copy, as base64 JPEG. The full photo is fetched on its own. */
  photo: { id: string; thumbnail: string } | null;
  review: { rating: Rating; note: string | null } | null;
}
/** An item's price against the last one paid on an earlier day, both for ONE of `baseUnit`. */
export interface DayPrice {
  baseUnit: Unit;
  now: number;
  previous: number;
  previousMarket: string;
  previousOn: string;
}
export interface DayItemDTO extends TripItemDTO {
  tripId: string;
  marketName: string;
  /** Null when either price is missing, or it was never bought in a unit that compares. */
  price: DayPrice | null;
}
export interface DayReviewDTO {
  date: string;
  /** Grinding and other work included. */
  total: number;
  trips: TripListDTO[];
  items: (DayItemDTO & { price: (DayPrice & { change: PriceChange }) | null })[];
  /** What the comparable items cost beyond the prices paid before. Below zero means less. */
  againstLastTime: { items: number; difference: number };
}
/** Work paid for at the market, such as grinding, and the items it was done on. */
export interface TripServiceDTO {
  id: string;
  name: string;
  description: string | null;
  totalPrice: number | null;
  tripItemIds: string[];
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
  services: TripServiceDTO[];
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
