import type { Unit } from "../utils/units"
import type { Id, ISODateTime } from "./api.types"
import type { ItemRef, LastPurchase, StockStatus } from "./catalogue.types"

export type StockEvent = "initial" | "restock" | "purchase" | "use" | "adjust" | "flag_low" | "finish" | "remove"
export interface InventoryItem {
  id: Id
  itemId: Id
  name: string
  categoryId: Id | null
  categoryName: string | null
  quantity: number
  unit: Unit
  minQuantity: number | null
  status: StockStatus
  flaggedLow: boolean
  statusSince: ISODateTime
  lastRestockedAt: ISODateTime | null
  note: string | null
  onList: boolean
  lastPurchase: LastPurchase | null
}
export interface InventorySummary {
  total: number
  inStock: number
  runningLow: number
  finished: number
}
export interface StockTransaction {
  id: Id
  kind: StockEvent
  quantityChange: number
  quantityAfter: number
  unit: Unit
  statusAfter: StockStatus
  note: string | null
  tripId: Id | null
  marketName: string | null
  createdAt: ISODateTime
}
export interface AddInventoryInput extends ItemRef {
  quantity: number
  unit: Unit
  minQuantity?: number | null
  note?: string | null
}
export interface UpdateInventoryInput {
  name?: string
  categoryId?: Id | null
  quantity: number
  unit: Unit
  minQuantity: number | null
  note?: string | null
}
export interface AdjustInventoryInput {
  mode: "add" | "use"
  quantity: number
  unit: Unit
  note?: string | null
}
