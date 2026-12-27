export const NOTIFICATION_TYPES = ["inventory.running_low", "inventory.finished", "inventory.not_replenished", "food.running_low", "food.finished", "list.stale_items", "reminder.due"] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/** Everything shows in the app; only reminders are emailed unless the person asks for more. */
export const EMAIL_ON_BY_DEFAULT: readonly NotificationType[] = ["reminder.due"];

export interface NotifyInput {
  householdId: string;
  /** Limits it to one person; otherwise everyone in the household. */
  userId?: string;
  type: NotificationType;
  title: string;
  body: string;
  linkPath?: string;
  itemId?: string;
  dedupeKey: string;
}
export interface NotificationDTO {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  linkPath: string | null;
  itemId: string | null;
  surfaceAt: Date;
  readAt: Date | null;
  createdAt: Date;
}
export interface PreferenceDTO {
  type: NotificationType;
  inApp: boolean;
  email: boolean;
}

export const NOTIFICATION_VIEWS = ["all", "unread", "snoozed"] as const;
export type NotificationView = (typeof NOTIFICATION_VIEWS)[number];

export const REPEATS = ["none", "weekly", "fortnightly", "monthly"] as const;
export type Repeat = (typeof REPEATS)[number];
export interface ReminderDTO {
  id: string;
  title: string;
  remindAt: Date;
  repeat: Repeat;
  status: "pending" | "done";
  shoppingListId: string | null;
  shoppingListName: string | null;
}
