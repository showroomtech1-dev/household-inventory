import type { Unit } from "../utils/units"
import type { Id, ISODay } from "./api.types"

export type StockStatus = "in_stock" | "running_low" | "finished"
export interface Category {
  id: Id
  name: string
  custom: boolean
  itemCount: number
}
export type Rating = "good" | "okay" | "bad"
/** How an item turned out the last time someone said so, which may be before the last purchase. */
export interface LastReview {
  rating: Rating
  note: string | null
  marketName: string
  purchasedOn: ISODay
}
export interface LastPurchase {
  quantity: number
  unit: Unit
  totalPrice: number | null
  marketId: Id
  marketName: string
  purchasedOn: ISODay
}
export interface StockRef {
  inventoryId: Id
  quantity: number
  unit: Unit
  status: StockStatus
}
export interface CatalogueItem {
  id: Id
  name: string
  categoryId: Id | null
  defaultUnit: Unit
  categoryName: string | null
  stock: StockRef | null
  lastPurchase: LastPurchase | null
}
/** How a form names an item: by id, or by name when it may be new. */
export interface ItemRef {
  itemId?: Id
  name?: string
  categoryId?: Id | null
}
