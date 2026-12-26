import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useAuth } from "../../contexts/AuthContext"
import { useLists } from "../../hooks/useLists"
import { useReminderActions } from "../../hooks/useNotifications"
import type { Reminder, Repeat } from "../../types/notification.types"
import { isPast, localInputToIso, shiftDays, todayIn, toLocalInput } from "../../utils/formatDate"
import { nameField, optionalId } from "../../utils/formSchemas"
import { options, REPEAT_LABELS } from "../../utils/labels"
import { Button } from "../shared/Button"
import { Input, Select } from "../shared/Field"
import { Modal } from "../shared/Modal"

/** Mirrors the backend createReminderSchema. */
const schema = z.object({ title: nameField(2, 160), at: z.string().min(1, "Choose a day and time"), repeat: z.enum(Object.keys(REPEAT_LABELS) as [Repeat, ...Repeat[]]), shoppingListId: optionalId })
type Values = z.input<typeof schema>

export function ReminderForm({ open, reminder, onClose }: { open: boolean; reminder?: Reminder | null; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={reminder ? "Edit reminder" : "Set a shopping reminder"} data-cy="reminder-dialog">
      <Fields reminder={reminder} onClose={onClose} />
    </Modal>
  )
}
function Fields({ reminder, onClose }: { reminder?: Reminder | null; onClose: () => void }) {
  const { timeZone } = useAuth()
  const { save } = useReminderActions()
  const lists = useLists("active")
  const past = reminder && isPast(reminder.remindAt)
  const { register, handleSubmit, formState, setError } = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: reminder?.title ?? "",
      at: reminder && !past ? toLocalInput(reminder.remindAt, timeZone) : `${shiftDays(todayIn(timeZone), 1)}T09:00`,
      repeat: reminder?.repeat ?? "none",
      shoppingListId: reminder?.shoppingListId ?? "",
    },
  })
  const { errors } = formState
  const submit = handleSubmit(({ at, ...v }) => {
    const remindAt = localInputToIso(at, timeZone)
    if (isPast(remindAt)) return setError("at", { message: "Choose a time in the future" })
    save.run({ id: reminder?.id, input: { ...v, remindAt } }, { onSuccess: onClose })
  })
  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
      <Input label="Remind me to" placeholder="e.g. Go to the market for the month's food" {...register("title")} error={errors.title?.message} data-cy="reminder-title" />
      <Input label="When?" type="datetime-local" {...register("at")} error={errors.at?.message} data-cy="reminder-at" />
      <Select label="Repeat" options={options(REPEAT_LABELS)} {...register("repeat")} data-cy="reminder-repeat" />
      {/* Keyed so the chosen list appears once the lists have loaded. */}
      <Select key={lists.items.length} label="Shopping list (optional)" placeholder="None" options={lists.items.map((l) => ({ value: l.id, label: l.name }))} {...register("shoppingListId")} data-cy="reminder-list" />
      <Button type="submit" className="w-full" loading={save.loading} data-cy="reminder-save">
        {reminder ? "Save reminder" : "Set reminder"}
      </Button>
    </form>
  )
}
