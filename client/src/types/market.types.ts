import type { Id, ISODay } from "./api.types"

export type MarketKind = "open_market" | "shop" | "supermarket" | "online" | "other"
export interface Market {
  id: Id
  name: string
  kind: MarketKind
  location: string | null
  description: string | null
  tripCount: number
  totalSpent: number
  lastVisitedOn: ISODay | null
}
export interface MarketInput {
  name: string
  kind: MarketKind
  location?: string | null
  description?: string | null
}
