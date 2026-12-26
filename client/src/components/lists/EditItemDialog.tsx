import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useListItemActions } from "../../hooks/useLists"
import type { Priority, ShoppingListItem } from "../../types/list.types"
import { amountField, asText, noteField, unitField } from "../../utils/formSchemas"
import { options, PRIORITY_LABELS } from "../../utils/labels"
import { Button } from "../shared/Button"
import { Input, Select, Textarea } from "../shared/Field"
import { Modal } from "../shared/Modal"
import { UnitSelect } from "../shared/Pickers"

/** Mirrors the backend updateListItemSchema. */
const schema = z.object({ quantity: amountField, unit: unitField, priority: z.enum(Object.keys(PRIORITY_LABELS) as [Priority, ...Priority[]]), note: noteField(300) })

export function EditItemDialog({ listId, item, onClose }: { listId: string; item: ShoppingListItem | null; onClose: () => void }) {
  return (
    <Modal open={item !== null} onClose={onClose} title={item?.name ?? ""} description="This is what you plan to buy. It doesn't change your household stock." data-cy="edit-item-dialog">
      {item && <Fields listId={listId} item={item} onClose={onClose} />}
    </Modal>
  )
}
function Fields({ listId, item, onClose }: { listId: string; item: ShoppingListItem; onClose: () => void }) {
  const { update } = useListItemActions(listId)
  const { register, handleSubmit, formState } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { quantity: asText(item.quantity), unit: item.unit, priority: item.priority, note: item.note ?? "" },
  })
  const { errors } = formState
  const submit = handleSubmit((v) => update.run({ id: item.id, ...v }, { onSuccess: onClose }))
  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
      <div className="grid grid-cols-2 gap-3">
        <Input label="How much" inputMode="decimal" {...register("quantity")} error={errors.quantity?.message} data-cy="edit-quantity" />
        <UnitSelect {...register("unit")} data-cy="edit-unit" />
      </div>
      <Select label="Priority" options={options(PRIORITY_LABELS)} {...register("priority")} data-cy="edit-priority" />
      <Textarea label="Note (optional)" rows={2} {...register("note")} error={errors.note?.message} data-cy="edit-note" />
      <Button type="submit" className="w-full" loading={update.loading} data-cy="edit-save">
        Save
      </Button>
    </form>
  )
}
