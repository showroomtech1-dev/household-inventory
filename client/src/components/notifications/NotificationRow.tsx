import { AlarmClock, BellRing, ClipboardList, Eye, EyeOff, ListPlus, PackageX } from "lucide-react"
import { memo } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "../../contexts/AuthContext"
import type { AppNotification, NotificationType } from "../../types/notification.types"
import { cn } from "../../utils/cn"
import { formatDateTime, isPast, relative } from "../../utils/formatDate"
import { Button } from "../shared/Button"
import { Jar } from "../shared/Jar"
import { Menu } from "../shared/Menu"

function TypeIcon({ type }: { type: NotificationType }) {
  if (type === "inventory.running_low" || type === "food.running_low") return <Jar status="running_low" className="size-6" />
  if (type === "inventory.finished" || type === "food.finished") return <Jar status="finished" className="size-6" />
  const Icon = type === "inventory.not_replenished" ? PackageX : type === "list.stale_items" ? ClipboardList : BellRing
  return <Icon className="size-6 shrink-0 text-link" aria-hidden />
}

interface Props {
  notification: AppNotification
  adding: boolean
  onRead: (n: AppNotification, read: boolean) => void
  onSnooze: (n: AppNotification) => void
  onAddToList: (n: AppNotification) => void
}
export const NotificationRow = memo(({ notification: n, adding, onRead, onSnooze, onAddToList }: Props) => {
  const { timeZone } = useAuth()
  const unread = n.readAt === null
  const snoozed = !isPast(n.surfaceAt)
  const text = (
    <>
      <span className={cn("block text-sm text-fg", unread ? "font-bold" : "font-medium")}>
        {n.title}
        {unread && <span className="sr-only"> (unread)</span>}
      </span>
      <span className="mt-0.5 block text-sm text-fg-muted">{n.body}</span>
      <span className="mt-1 block text-xs text-fg-subtle">{snoozed ? `Back ${formatDateTime(n.surfaceAt, timeZone)}` : relative(n.surfaceAt)}</span>
    </>
  )
  return (
    <li className={cn("relative flex items-start gap-3 py-3.5 pr-1.5 pl-4", unread && "bg-brand-soft/50")} data-cy="notification">
      <TypeIcon type={n.type} />
      <div className="min-w-0 flex-1">
        {n.linkPath ? (
          <Link to={n.linkPath} onClick={() => unread && onRead(n, true)} className="block hover:underline" data-cy="notification-open">
            {text}
          </Link>
        ) : (
          text
        )}
        {n.itemId && !snoozed && (
          <Button size="sm" variant="secondary" className="mt-2.5" loading={adding} onClick={() => onAddToList(n)} icon={<ListPlus className="size-4" aria-hidden />} data-cy="notification-add-to-list">
            Add to list
          </Button>
        )}
      </div>
      <Menu
        label={`Options for ${n.title}`}
        items={[
          { label: unread ? "Mark as read" : "Mark as unread", icon: unread ? <Eye aria-hidden /> : <EyeOff aria-hidden />, onSelect: () => onRead(n, unread), "data-cy": "notification-read" },
          { label: snoozed ? "Change when it's back" : "Snooze", icon: <AlarmClock aria-hidden />, onSelect: () => onSnooze(n), "data-cy": "notification-snooze" },
        ]}
      />
    </li>
  )
})
NotificationRow.displayName = "NotificationRow"
