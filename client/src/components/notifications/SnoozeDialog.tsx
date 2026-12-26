import { useAuth } from "../../contexts/AuthContext"
import { useNotificationActions } from "../../hooks/useNotifications"
import type { AppNotification } from "../../types/notification.types"
import { formatDateTime, hoursFromNow, localInputToIso, shiftDays, todayIn } from "../../utils/formatDate"
import { Button } from "../shared/Button"
import { Modal } from "../shared/Modal"

export function SnoozeDialog({ notification, onClose }: { notification: AppNotification | null; onClose: () => void }) {
  return (
    <Modal open={notification !== null} onClose={onClose} title="Remind me again" description={notification?.title} size="sm" data-cy="snooze-dialog">
      {notification && <Choices id={notification.id} onClose={onClose} />}
    </Modal>
  )
}
function Choices({ id, onClose }: { id: string; onClose: () => void }) {
  const { timeZone } = useAuth()
  const { snooze } = useNotificationActions()
  const morning = (days: number) => localInputToIso(`${shiftDays(todayIn(timeZone), days)}T08:00`, timeZone)
  const choices = [
    { label: "In 3 hours", until: () => hoursFromNow(3) },
    { label: "Tomorrow morning", until: () => morning(1) },
    { label: "In 3 days", until: () => morning(3) },
    { label: "Next week", until: () => morning(7) },
  ]
  return (
    <ul className="space-y-2">
      {choices.map((c) => (
        <li key={c.label}>
          <Button variant="secondary" className="w-full justify-between" disabled={snooze.loading} onClick={() => snooze.run({ id, until: c.until() }, { onSuccess: onClose })} data-cy="snooze-choice">
            {c.label}
            <span className="text-xs font-normal text-fg-muted">{formatDateTime(c.until(), timeZone)}</span>
          </Button>
        </li>
      ))}
    </ul>
  )
}
