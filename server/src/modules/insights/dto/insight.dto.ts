import type { Unit } from "../../../shared/domain/units";
import type { PriceSummaryDTO } from "../../prices/dto/price.dto";

export type SuggestionKind = "finished" | "running_low" | "due" | "together";
export interface SuggestionDTO {
  itemId: string;
  name: string;
  categoryName: string | null;
  kind: SuggestionKind;
  reason: string;
  /** What was bought last time, or one of the unit it is kept in. */
  quantity: number;
  unit: Unit;
}
export interface SuggestionsDTO {
  items: SuggestionDTO[];
  priceIncreases: PriceSummaryDTO[];
  /** Trips recorded so far, so the app can say when there isn't enough history yet. */
  tripCount: number;
}
export interface FrequentIngredientDTO {
  itemId: string;
  name: string;
  quantity: number;
  unit: Unit;
  timesBought: number;
}

export interface AttentionRow {
  itemId: string;
  name: string;
  categoryName: string | null;
  status: "finished" | "running_low";
  days: number;
  stockQuantity: number;
  stockUnit: Unit;
  lastQuantity: number | null;
  lastUnit: Unit | null;
}
export interface RegularRow {
  itemId: string;
  name: string;
  categoryName: string | null;
  dates: string[];
  lastQuantity: number;
  lastUnit: Unit;
}
export interface TogetherRow {
  itemId: string;
  name: string;
  categoryName: string | null;
  withName: string;
  together: number;
  total: number;
  lastQuantity: number;
  lastUnit: Unit;
}

export interface ReportDTO {
  totals: { spent: number; trips: number; averagePerTrip: number; items: number; unpriced: number };
  monthly: { month: string; spent: number; trips: number }[];
  byCategory: { name: string; spent: number }[];
  frequentItems: { itemId: string; name: string; times: number }[];
  expensiveItems: { itemId: string; name: string; spent: number; times: number }[];
  markets: { marketId: string; name: string; trips: number; spent: number }[];
  priceIncreases: PriceSummaryDTO[];
  finishedItems: { itemId: string; name: string; times: number }[];
}
