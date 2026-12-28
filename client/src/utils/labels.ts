import type { Rating, StockStatus } from "../types/catalogue.types"
import type { StockEvent } from "../types/inventory.types"
import type { ListSource, Priority } from "../types/list.types"
import type { MarketKind } from "../types/market.types"
import type { NotificationType, Repeat } from "../types/notification.types"

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info"
export const STOCK_LABELS: Record<StockStatus, string> = { in_stock: "In stock", running_low: "Running low", finished: "Finished" }
export const STOCK_TONES: Record<StockStatus, Tone> = { in_stock: "success", running_low: "warning", finished: "danger" }
/** Cooked food has the same three states as stock, in words that suit a pot. */
export const FOOD_LABELS: Record<StockStatus, string> = { in_stock: "Some left", running_low: "Almost finished", finished: "Finished" }
export const RATING_LABELS: Record<Rating, string> = { good: "Good", okay: "Okay", bad: "Bad" }
export const PRIORITY_LABELS: Record<Priority, string> = { high: "Must buy", normal: "Normal", low: "If there's money left" }
export const SOURCE_LABELS: Record<ListSource, string> = { manual: "Added by you", meal: "From a meal", inventory: "From household stock", suggestion: "Suggested", history: "Bought before" }
export const MARKET_LABELS: Record<MarketKind, string> = { open_market: "Open market", shop: "Shop", supermarket: "Supermarket", online: "Online store", other: "Other" }
export const REPEAT_LABELS: Record<Repeat, string> = { none: "Just once", weekly: "Every week", fortnightly: "Every two weeks", monthly: "Every month" }
export const EVENT_LABELS: Record<StockEvent, string> = {
  initial: "Started tracking",
  restock: "Added stock",
  purchase: "Brought home",
  use: "Used",
  adjust: "Corrected",
  flag_low: "Marked as almost finished",
  finish: "Marked as finished",
  remove: "Stopped tracking",
}
export const NOTIFICATION_LABELS: Record<NotificationType, { label: string; hint: string }> = {
  "inventory.running_low": { label: "Running low", hint: "Stock drops to its minimum, or you mark it almost finished." },
  "inventory.finished": { label: "Finished", hint: "Something runs out." },
  "inventory.not_replenished": { label: "Still not replaced", hint: "A finished item hasn't been bought after a few days." },
  "food.running_low": { label: "Cooked food almost finished", hint: "One portion is left, or someone marks it almost finished." },
  "food.finished": { label: "Cooked food finished", hint: "The pot is empty, so you can plan the next meal." },
  "list.stale_items": { label: "Waiting on a list", hint: "Items have sat on a shopping list for too long." },
  "reminder.due": { label: "Shopping reminders", hint: "Reminders you set yourself." },
}

export const options = <K extends string>(labels: Record<K, string>): { value: K; label: string }[] => (Object.keys(labels) as K[]).map((value) => ({ value, label: labels[value] }))
export const plural = (n: number, one: string, many = `${one}s`): string => `${n.toLocaleString("en")} ${n === 1 ? one : many}`
/** 95 reads as "1 hr 35 min". */
export const duration = (minutes: number): string => [minutes >= 60 && `${Math.floor(minutes / 60)} hr`, minutes % 60 > 0 && `${minutes % 60} min`].filter(Boolean).join(" ")
