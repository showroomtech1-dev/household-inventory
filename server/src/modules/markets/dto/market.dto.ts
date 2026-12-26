export const MARKET_KINDS = ["open_market", "shop", "supermarket", "online", "other"] as const;
export type MarketKind = (typeof MARKET_KINDS)[number];

export interface MarketDTO {
  id: string;
  name: string;
  kind: MarketKind;
  location: string | null;
  description: string | null;
  tripCount: number;
  totalSpent: number;
  lastVisitedOn: string | null;
}
