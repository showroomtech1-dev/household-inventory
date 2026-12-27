import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"
import { useListActions } from "../../hooks/useLists"
import type { ShoppingListSummary } from "../../types/list.types"
import { noteField, optionalId } from "../../utils/formSchemas"
import { Button } from "../shared/Button"
import { Input, Textarea } from "../shared/Field"
import { Modal } from "../shared/Modal"
import { MarketSelect } from "../shared/Pickers"

/** Mirrors the backend createListSchema. An empty name lets the API name it by date. */
const schema = z.object({ name: z.string().trim().max(120, "Use at most 120 characters"), marketId: optionalId, plannedFor: optionalId, notes: noteField(500) })
type Values = z.input<typeof schema>

interface Props {
  open: boolean
  list?: ShoppingListSummary
  onClose: () => void
  onSaved?: (id: string) => void
}
export function ListForm({ open, list, onClose, onSaved }: Props) {
  return (
    <Modal open={open} onClose={onClose} title={list ? "Edit list" : "Create a shopping list"} data-cy="list-dialog">
      <Fields list={list} onClose={onClose} onSaved={onSaved} />
    </Modal>
  )
}
function Fields({ list, onClose, onSaved }: Omit<Props, "open">) {
  const { create, update } = useListActions()
  const { register, control, handleSubmit, formState } = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: list?.name ?? "", marketId: list?.marketId ?? "", plannedFor: list?.plannedFor ?? "", notes: list?.notes ?? "" },
  })
  const { errors } = formState
  const submit = handleSubmit((v) => {
    const fields = { ...v, name: v.name || undefined }
    if (list) update.run({ id: list.id, ...fields }, { onSuccess: onClose })
    else
      create.run(fields, {
        onSuccess: (r) => {
          onClose()
          onSaved?.(r.id)
        },
      })
  })
  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
      <Input label="Name" placeholder="e.g. Saturday market" hint={list ? undefined : "Leave it empty and we'll name it by date."} {...register("name")} error={errors.name?.message} data-cy="list-name" />
      <Input label="When are you going? (optional)" type="date" clearable {...register("plannedFor")} error={errors.plannedFor?.message} data-cy="list-date" />
      <Controller control={control} name="marketId" render={({ field }) => <MarketSelect label="Where? (optional)" placeholder="Decide later" value={field.value} onChange={field.onChange} creatable data-cy="list-market" />} />
      <Textarea label="Notes (optional)" rows={2} {...register("notes")} error={errors.notes?.message} data-cy="list-notes" />
      <Button type="submit" className="w-full" loading={create.loading || update.loading} data-cy="list-save">
        {list ? "Save changes" : "Create list"}
      </Button>
    </form>
  )
}
