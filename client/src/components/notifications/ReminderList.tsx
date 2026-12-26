import { BellPlus, BellRing, Pencil, Trash2 } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "../../contexts/AuthContext"
import { useReminderActions, useReminders } from "../../hooks/useNotifications"
import type { Reminder, ReminderStatus } from "../../types/notification.types"
import { formatDateTime } from "../../utils/formatDate"
import { REPEAT_LABELS } from "../../utils/labels"
import { Button } from "../shared/Button"
import { RowList } from "../shared/Layout"
import { Menu } from "../shared/Menu"
import { Pagination, SegmentedControl } from "../shared/Navigation"
import { EmptyState, QueryState } from "../shared/States"
import { ReminderForm } from "./ReminderForm"

export function ReminderList() {
  const { timeZone } = useAuth()
  const [status, setStatus] = useState<ReminderStatus>("pending")
  const reminders = useReminders(status)
  const { remove } = useReminderActions()
  const [form, setForm] = useState<{ reminder: Reminder | null } | null>(null)
  const add = (
    <Button onClick={() => setForm({ reminder: null })} icon={<BellPlus className="size-4.5" aria-hidden />} data-cy="add-reminder">
      Set a reminder
    </Button>
  )
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          label="Reminders"
          value={status}
          onChange={setStatus}
          options={[
            { value: "pending", label: "Upcoming" },
            { value: "done", label: "Past" },
          ]}
          data-cy="reminder-status"
        />
        {add}
      </div>
      <QueryState
        loading={reminders.loading}
        error={reminders.error}
        onRetry={reminders.refresh}
        empty={!reminders.items.length}
        emptyState={
          <EmptyState icon={<BellRing aria-hidden />} title={status === "pending" ? "No reminders set" : "No past reminders"} message="A reminder shows here and is emailed to you when it's time. You can turn the email off in Settings." />
        }
      >
        <RowList aria-label="Reminders">
          {reminders.items.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-3 pr-1.5 pl-4" data-cy="reminder">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold break-words">{r.title}</p>
                <p className="text-xs text-fg-muted">
                  {formatDateTime(r.remindAt, timeZone)}
                  {r.repeat !== "none" && `, ${REPEAT_LABELS[r.repeat].toLowerCase()}`}
                </p>
                {r.shoppingListId && (
                  <Link to={`/lists/${r.shoppingListId}`} className="text-xs font-semibold text-link hover:underline">
                    {r.shoppingListName}
                  </Link>
                )}
              </div>
              <Menu
                label={`Options for ${r.title}`}
                items={[
                  { label: status === "done" ? "Set again" : "Edit", icon: <Pencil aria-hidden />, onSelect: () => setForm({ reminder: r }), "data-cy": "reminder-edit" },
                  { label: "Remove", icon: <Trash2 aria-hidden />, onSelect: () => remove.run(r.id), destructive: true, "data-cy": "reminder-remove" },
                ]}
              />
            </li>
          ))}
        </RowList>
        <Pagination {...reminders} />
      </QueryState>
      <ReminderForm open={form !== null} reminder={form?.reminder} onClose={() => setForm(null)} />
    </>
  )
}
