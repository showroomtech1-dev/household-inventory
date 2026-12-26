import { BellOff, CheckCheck, SlidersHorizontal } from "lucide-react"
import { useCallback, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { NotificationRow } from "../components/notifications/NotificationRow"
import { ReminderList } from "../components/notifications/ReminderList"
import { SnoozeDialog } from "../components/notifications/SnoozeDialog"
import { Button, ButtonLink } from "../components/shared/Button"
import { Page, PageHeader, RowList } from "../components/shared/Layout"
import { Pagination, Tabs } from "../components/shared/Navigation"
import { EmptyState, QueryState } from "../components/shared/States"
import { useAddToList } from "../hooks/useLists"
import { useNotificationActions, useNotifications, useUnreadCount } from "../hooks/useNotifications"
import type { AppNotification, NotificationView } from "../types/notification.types"

type Tab = NotificationView | "reminders"
const EMPTY: Record<NotificationView, { title: string; message: string }> = {
  all: { title: "Nothing yet", message: "You'll hear when something runs low or finishes, and when a reminder is due." },
  unread: { title: "All caught up", message: "Nothing is waiting to be read." },
  snoozed: { title: "Nothing snoozed", message: "Snoozed notifications wait here until their time comes." },
}

function Feed({ view }: { view: NotificationView }) {
  const feed = useNotifications(view)
  const { setRead } = useNotificationActions()
  const add = useAddToList()
  const { run: runRead } = setRead
  const { run: runAdd } = add
  const [snoozing, setSnoozing] = useState<AppNotification | null>(null)
  const onRead = useCallback((n: AppNotification, read: boolean) => runRead({ id: n.id, read }), [runRead])
  const onAddToList = useCallback(
    (n: AppNotification) => {
      if (!n.itemId) return
      runAdd([{ itemId: n.itemId, source: "inventory" }], { onSuccess: () => runRead({ id: n.id, read: true }) })
    },
    [runAdd, runRead],
  )
  return (
    <QueryState loading={feed.loading} error={feed.error} onRetry={feed.refresh} empty={!feed.items.length} emptyState={<EmptyState icon={<BellOff aria-hidden />} {...EMPTY[view]} />}>
      <RowList aria-label="Notifications">
        {feed.items.map((n) => (
          <NotificationRow key={n.id} notification={n} adding={add.variables?.[0].itemId === n.itemId && n.itemId !== null} onRead={onRead} onSnooze={setSnoozing} onAddToList={onAddToList} />
        ))}
      </RowList>
      <Pagination {...feed} />
      <SnoozeDialog notification={snoozing} onClose={() => setSnoozing(null)} />
    </QueryState>
  )
}

export default function NotificationsPage() {
  const [params, setParams] = useSearchParams()
  const raw = params.get("tab")
  const tab: Tab = raw === "unread" || raw === "snoozed" || raw === "reminders" ? raw : "all"
  const unread = useUnreadCount()
  const { markAllRead } = useNotificationActions()
  return (
    <Page narrow>
      <PageHeader
        title="Notifications"
        actions={
          <>
            {unread > 0 && (
              <Button variant="secondary" loading={markAllRead.loading} onClick={() => markAllRead.run()} icon={<CheckCheck className="size-4.5" aria-hidden />} data-cy="mark-all-read">
                Mark all read
              </Button>
            )}
            <ButtonLink to="/settings?tab=notifications" variant="ghost" icon={<SlidersHorizontal className="size-4.5" aria-hidden />} data-cy="notification-settings">
              Choose what you get
            </ButtonLink>
          </>
        }
      />
      <Tabs<Tab>
        label="Notifications"
        value={tab}
        onChange={(v) => setParams(v === "all" ? {} : { tab: v }, { replace: true })}
        options={[
          { value: "all", label: "All" },
          { value: "unread", label: "Unread", count: unread || undefined },
          { value: "snoozed", label: "Snoozed" },
          { value: "reminders", label: "Reminders" },
        ]}
      />
      {tab === "reminders" ? <ReminderList /> : <Feed key={tab} view={tab} />}
    </Page>
  )
}
