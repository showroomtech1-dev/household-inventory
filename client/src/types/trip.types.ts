import type { Unit } from "../utils/units"
import type { Id, ISODateTime, ISODay } from "./api.types"
import type { ItemRef } from "./catalogue.types"

export interface TripListItem {
  id: Id
  marketId: Id
  marketName: string
  shoppedOn: ISODay
  itemCount: number
  total: number
  unpricedCount: number
  /** Bought but not yet confirmed as brought home. */
  awaitingStock: number
  itemNames: string[]
  notes: string | null
}
export interface TripItem {
  id: Id
  itemId: Id
  name: string
  description: string | null
  quantity: number
  unit: Unit
  unitPrice: number | null
  totalPrice: number | null
  original: { quantity: number; unit: Unit; totalPrice: number | null } | null
  voidedAt: ISODateTime | null
  stockedAt: ISODateTime | null
  /** The unit this item is kept in at home, when it is tracked. */
  stockUnit: Unit | null
  /** The small copy, as base64 JPEG. */
  photo: { id: Id; thumbnail: string } | null
}
/** Work paid for at the market, such as grinding. One price covers all its items. */
export interface TripServiceCharge {
  id: Id
  name: string
  description: string | null
  totalPrice: number | null
  tripItemIds: Id[]
}
export type TripServiceInput = Omit<TripServiceCharge, "id">
export interface TripCorrection {
  id: Id
  itemName: string | null
  before: Record<string, unknown>
  after: Record<string, unknown>
  reason: string | null
  createdAt: ISODateTime
}
export interface Trip extends Omit<TripListItem, "itemNames"> {
  listId: Id | null
  listName: string | null
  currency: string
  items: TripItem[]
  services: TripServiceCharge[]
  corrections: TripCorrection[]
}
export interface CreateTripInput {
  marketId: Id
  shoppedOn: ISODay
  notes?: string | null
  items: (ItemRef & { description?: string | null; quantity: number; unit: Unit; totalPrice?: number | null })[]
}
export interface UpdateTripInput {
  marketId?: Id
  shoppedOn?: ISODay
  notes?: string | null
  reason?: string | null
}
export type AddTripItemInput = CreateTripInput["items"][number]
export interface CorrectTripItemInput {
  /** Swaps the line to another item. */
  item?: ItemRef
  description?: string | null
  quantity?: number
  unit?: Unit
  totalPrice?: number | null
  voided?: boolean
  reason?: string | null
}
export interface StockTripInput {
  items: { tripItemId: Id; quantity: number; unit: Unit }[]
}
