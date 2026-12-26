import { NotificationEndpoints, ReminderEndpoints } from "../endpoints/notification.endpoints"
import type { NotificationPreference, NotificationView, ReminderInput, ReminderStatus } from "../types/notification.types"
import { AFFECTS } from "./queryKeys"
import { useApiMutation, useApiQuery, usePaginatedQuery } from "./useApi"

export const useNotifications = (view: NotificationView) => usePaginatedQuery(["notifications", "list", view], (page) => NotificationEndpoints.fetchAll({ view, page, limit: 20 }))
export const useUnreadCount = () => useApiQuery(["notifications", "unread"], NotificationEndpoints.unreadCount, { refetchInterval: 60_000 }).data?.count ?? 0

export function useNotificationActions() {
  const invalidate = AFFECTS.notification
  return {
    /** Happens on the way to the linked page, so a failure stays quiet. */
    setRead: useApiMutation((v: { id: string; read: boolean }) => NotificationEndpoints.setRead(v.id, v.read), { invalidate, silentError: true }),
    markAllRead: useApiMutation(NotificationEndpoints.markAllRead, { success: "All marked as read", invalidate }),
    snooze: useApiMutation((v: { id: string; until: string }) => NotificationEndpoints.snooze(v.id, v.until), { success: "Snoozed", invalidate }),
  }
}
export const useNotificationPreferences = () => useApiQuery(["notifications", "preferences"], NotificationEndpoints.preferences)
export const useSavePreferences = () => useApiMutation((v: NotificationPreference[]) => NotificationEndpoints.savePreferences(v), { success: "Preferences saved", invalidate: [["notifications", "preferences"]] })

export const useReminders = (status: ReminderStatus) => usePaginatedQuery(["reminders", { status }], (page) => ReminderEndpoints.fetchAll({ status, page, limit: 20 }))
export function useReminderActions() {
  const invalidate = AFFECTS.reminder
  return {
    save: useApiMutation((v: { id?: string; input: ReminderInput }) => (v.id ? ReminderEndpoints.update(v.id, v.input) : ReminderEndpoints.create(v.input)), { success: "Reminder set", invalidate }),
    remove: useApiMutation(ReminderEndpoints.remove, { success: "Reminder removed", invalidate }),
  }
}
