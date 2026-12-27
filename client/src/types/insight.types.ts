import type { Unit } from "../utils/units"
import type { Id, ISODay } from "./api.types"
import type { CookedFood } from "./food.types"
import type { InventorySummary } from "./inventory.types"
import type { ShoppingListSummary } from "./list.types"
import type { Reminder } from "./notification.types"
import type { PriceSummary } from "./price.types"
import type { TripListItem } from "./trip.types"

export interface MonthlySpend {
  /** e.g. 2026-12 */
  month: string
  spent: number
  trips: number
}
export interface Spending {
  lastTrip: TripListItem | null
  thisMonth: number
  lastMonth: number
  monthly: MonthlySpend[]
  priceChanges: PriceSummary[]
}
export interface Dashboard {
  stock: InventorySummary
  pendingListItems: number
  currentList: ShoppingListSummary | null
  /** Null for someone whose role doesn't show what the household spends. */
  spending: Spending | null
  reminders: Reminder[]
  /** What is left to eat, oldest first. */
  cookedFood: CookedFood[]
}
export type SuggestionKind = "finished" | "running_low" | "due" | "together"
export interface Suggestion {
  itemId: Id
  name: string
  categoryName: string | null
  kind: SuggestionKind
  reason: string
  quantity: number
  unit: Unit
}
export interface Suggestions {
  items: Suggestion[]
  priceIncreases: PriceSummary[]
  tripCount: number
}
export interface FrequentIngredient {
  itemId: Id
  name: string
  quantity: number
  unit: Unit
  timesBought: number
}
export interface ReportFilters {
  from: ISODay
  to: ISODay
  marketId?: Id
  categoryId?: Id
}
export interface Report {
  totals: { spent: number; trips: number; averagePerTrip: number; items: number; unpriced: number }
  monthly: MonthlySpend[]
  byCategory: { name: string; spent: number }[]
  frequentItems: { itemId: Id; name: string; times: number }[]
  expensiveItems: { itemId: Id; name: string; spent: number; times: number }[]
  markets: { marketId: Id; name: string; trips: number; spent: number }[]
  priceIncreases: PriceSummary[]
  finishedItems: { itemId: Id; name: string; times: number }[]
}
