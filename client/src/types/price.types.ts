import type { Unit } from "../utils/units"
import type { Id, ISODay } from "./api.types"

export type PriceSort = "recent" | "increase" | "decrease" | "name"
export interface PriceChange {
  amount: number
  percent: number | null
}
export interface PriceSummary {
  itemId: Id
  name: string
  categoryName: string | null
  /** Every price here is for ONE of this unit. */
  baseUnit: Unit
  records: number
  latest: number
  previous: number | null
  lowest: number
  highest: number
  average: number
  marketName: string
  purchasedOn: ISODay
  change: PriceChange | null
}
export interface PricePoint {
  id: Id
  purchasedOn: ISODay
  marketId: Id
  marketName: string
  quantity: number
  unit: Unit
  totalPrice: number
  baseUnit: Unit
  baseUnitPrice: number
  tripId: Id
}
export interface MarketPrice {
  marketId: Id
  marketName: string
  records: number
  latest: number
  latestOn: ISODay
  lowest: number
  average: number
}
export interface PriceGroup {
  baseUnit: Unit
  records: number
  latest: PricePoint
  previous: PricePoint | null
  lowest: PricePoint
  highest: PricePoint
  average: number
  change: PriceChange | null
  points: PricePoint[]
  markets: MarketPrice[]
}
export interface ItemPrices {
  itemId: Id
  name: string
  categoryName: string | null
  groups: PriceGroup[]
}
