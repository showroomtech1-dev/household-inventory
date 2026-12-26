import type { Unit } from "../../../shared/domain/units";

export interface PriceChange {
  amount: number;
  percent: number | null;
}
export interface PriceSummaryDTO {
  itemId: string;
  name: string;
  categoryName: string | null;
  /** All prices are per ONE of this unit. */
  baseUnit: Unit;
  records: number;
  latest: number;
  previous: number | null;
  lowest: number;
  highest: number;
  average: number;
  marketName: string;
  purchasedOn: string;
  change: PriceChange | null;
}
export interface PricePoint {
  id: string;
  purchasedOn: string;
  marketId: string;
  marketName: string;
  quantity: number;
  unit: Unit;
  totalPrice: number;
  baseUnit: Unit;
  baseUnitPrice: number;
  tripId: string;
}
export interface MarketPrice {
  marketId: string;
  marketName: string;
  records: number;
  latest: number;
  latestOn: string;
  lowest: number;
  average: number;
}
export interface PriceGroupDTO {
  baseUnit: Unit;
  records: number;
  latest: PricePoint;
  previous: PricePoint | null;
  lowest: PricePoint;
  highest: PricePoint;
  average: number;
  change: PriceChange | null;
  points: PricePoint[];
  markets: MarketPrice[];
}
export interface ItemPricesDTO {
  itemId: string;
  name: string;
  categoryName: string | null;
  groups: PriceGroupDTO[];
}
