import type { Unit } from "../utils/units"
import type { Id, ISODateTime, ISODay } from "./api.types"
import type { ItemRef, Rating } from "./catalogue.types"
import type { PriceChange } from "./price.types"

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
  /** Items someone has said something about. */
  reviewedCount: number
  itemNames: string[]
  notes: string | null
}
export interface ItemReview {
  rating: Rating
  note: string | null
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
  review: ItemReview | null
}
export interface DayItem extends TripItem {
  tripId: Id
  marketName: string
  /** Against the last price paid on an earlier day, both for ONE of `baseUnit`. Null when they can't be compared. */
  price: { baseUnit: Unit; now: number; previous: number; previousMarket: string; previousOn: ISODay; change: PriceChange } | null
}
/** Everything bought on one day, across every trip. */
export interface DayReview {
  date: ISODay
  total: number
  trips: TripListItem[]
  items: DayItem[]
  /** What the comparable items cost beyond the prices paid before. Below zero means less. */
  againstLastTime: { items: number; difference: number }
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
