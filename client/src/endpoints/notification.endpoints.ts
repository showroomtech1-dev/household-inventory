import { wrapCall } from "../transport/http"
import type { ListParams } from "../types/api.types"
import type { AppNotification, NotificationPreference, NotificationView, Reminder, ReminderInput, ReminderStatus } from "../types/notification.types"

export const NotificationEndpoints = {
  fetchAll: (params: ListParams & { view: NotificationView }) => wrapCall<AppNotification[]>("GET", "/notifications", params),
  unreadCount: () => wrapCall<{ count: number }>("GET", "/notifications/unread-count"),
  setRead: (id: string, read: boolean) => wrapCall("POST", `/notifications/${id}/read`, { read }),
  markAllRead: () => wrapCall("POST", "/notifications/read-all"),
  snooze: (id: string, until: string) => wrapCall("POST", `/notifications/${id}/snooze`, { until }),
  preferences: () => wrapCall<NotificationPreference[]>("GET", "/notifications/preferences"),
  savePreferences: (preferences: NotificationPreference[]) => wrapCall<unknown>("PUT", "/notifications/preferences", { preferences }),
}
export const ReminderEndpoints = {
  fetchAll: (params: ListParams & { status: ReminderStatus }) => wrapCall<Reminder[]>("GET", "/reminders", params),
  create: (payload: ReminderInput) => wrapCall<{ id: string }>("POST", "/reminders", payload),
  update: (id: string, payload: ReminderInput) => wrapCall("PUT", `/reminders/${id}`, payload),
  remove: (id: string) => wrapCall("DELETE", `/reminders/${id}`),
}
