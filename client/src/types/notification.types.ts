import type { Id, ISODateTime } from "./api.types"

export type NotificationType = "inventory.running_low" | "inventory.finished" | "inventory.not_replenished" | "food.running_low" | "food.finished" | "list.stale_items" | "reminder.due"
export type NotificationView = "all" | "unread" | "snoozed"
export interface AppNotification {
  id: Id
  type: NotificationType
  title: string
  body: string
  linkPath: string | null
  itemId: Id | null
  surfaceAt: ISODateTime
  readAt: ISODateTime | null
  createdAt: ISODateTime
}
export interface NotificationPreference {
  type: NotificationType
  inApp: boolean
  email: boolean
}
export type Repeat = "none" | "weekly" | "fortnightly" | "monthly"
export type ReminderStatus = "pending" | "done"
export interface Reminder {
  id: Id
  title: string
  remindAt: ISODateTime
  repeat: Repeat
  status: ReminderStatus
  shoppingListId: Id | null
  shoppingListName: string | null
}
export interface ReminderInput {
  title: string
  remindAt: ISODateTime
  repeat: Repeat
  shoppingListId?: Id | null
}
