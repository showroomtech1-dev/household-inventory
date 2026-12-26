import type { Unit } from "../utils/units"
import type { Id, ISODateTime, ISODay } from "./api.types"
import type { ItemRef, LastPurchase, LastReview, StockRef } from "./catalogue.types"

export type Priority = "low" | "normal" | "high"
export type ListSource = "manual" | "meal" | "inventory" | "suggestion" | "history"
export type ListStatus = "active" | "completed"
export interface ShoppingListSummary {
  id: Id
  name: string
  status: ListStatus
  plannedFor: ISODay | null
  notes: string | null
  marketId: Id | null
  marketName: string | null
  itemCount: number
  purchasedCount: number
  spent: number
  tripId: Id | null
  createdAt: ISODateTime
  completedAt: ISODateTime | null
}
export interface ShoppingListItem {
  id: Id
  itemId: Id
  name: string
  categoryId: Id | null
  categoryName: string | null
  quantity: number
  unit: Unit
  priority: Priority
  source: ListSource
  note: string | null
  purchasedAt: ISODateTime | null
  purchasedQuantity: number | null
  purchasedUnit: Unit | null
  totalPrice: number | null
  createdAt: ISODateTime
  stock: StockRef | null
  lastPurchase: LastPurchase | null
  lastReview: LastReview | null
}
export interface ShoppingList extends ShoppingListSummary {
  items: ShoppingListItem[]
}
export interface ListFields {
  name?: string
  marketId?: Id | null
  plannedFor?: ISODay | null
  notes?: string | null
}
export interface AddListItem extends ItemRef {
  quantity?: number
  unit?: Unit
  priority?: Priority
  source?: ListSource
  note?: string | null
}
export interface UpdateListItem {
  quantity?: number
  unit?: Unit
  priority?: Priority
  note?: string | null
}
export interface AddItemsResult {
  listId: Id
  added: number
  merged: number
  skipped: number
}
export type PurchaseInput = { purchased: true; quantity?: number; unit?: Unit; totalPrice?: number | null } | { purchased: false }
export interface CompleteListInput {
  marketId: Id
  shoppedOn: ISODay
  notes?: string | null
  carryOver: boolean
}
export interface CompleteListResult {
  tripId: Id
  nextListId: Id | null
  carriedOver: number
}
