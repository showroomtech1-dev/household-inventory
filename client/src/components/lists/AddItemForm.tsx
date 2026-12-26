import { zodResolver } from "@hookform/resolvers/zod"
import { ChevronDown, Plus } from "lucide-react"
import { useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { z } from "zod"
import { useAddToList } from "../../hooks/useLists"
import type { Priority } from "../../types/list.types"
import { cn } from "../../utils/cn"
import { amountField, asText, itemField, noteField, optionalId, toNumber, unitField } from "../../utils/formSchemas"
import { options, PRIORITY_LABELS } from "../../utils/labels"
import { AmountHelp } from "../ai/AmountHelp"
import { Button } from "../shared/Button"
import { Input, Select } from "../shared/Field"
import { ItemPicker } from "../shared/ItemPicker"
import { CategorySelect, UnitSelect } from "../shared/Pickers"

/** Mirrors the backend addListItemsSchema, one item at a time. */
const schema = z.object({ item: itemField, quantity: amountField, unit: unitField, priority: z.enum(Object.keys(PRIORITY_LABELS) as [Priority, ...Priority[]]), categoryId: optionalId, note: noteField(300) })
type Values = z.input<typeof schema>
const EMPTY: Values = { item: { name: "" }, quantity: "1", unit: "piece", priority: "normal", categoryId: "", note: "" }

/** Stays open after each add, so a whole list can be typed in one go. */
export function AddItemForm({ listId, onAdded }: { listId: string; onAdded?: () => void }) {
  const add = useAddToList(listId)
  const [more, setMore] = useState(false)
  const { register, control, handleSubmit, formState, reset, setValue, setFocus } = useForm<Values, unknown, z.output<typeof schema>>({ resolver: zodResolver(schema), defaultValues: EMPTY })
  const { errors } = formState
  const [item, quantity] = useWatch({ control, name: ["item", "quantity"] })
  const isNew = !item.itemId
  const submit = handleSubmit(({ item, categoryId, ...v }) =>
    add.run([{ ...(item.itemId ? { itemId: item.itemId } : { name: item.name, categoryId }), ...v }], {
      onSuccess: () => {
        reset(EMPTY)
        setFocus("item.name")
        onAdded?.()
      },
    }),
  )
  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="rounded-2xl border border-line bg-surface p-4 shadow-card" data-cy="add-item-form">
      <div className="grid grid-cols-[1fr_1fr_auto] items-start gap-2.5 sm:grid-cols-[minmax(0,1fr)_6rem_8rem_auto]">
        <Controller
          control={control}
          name="item"
          render={({ field }) => (
            <ItemPicker
              label="Item"
              className="col-span-3 sm:col-span-1"
              value={field.value}
              error={errors.item?.message ?? errors.item?.name?.message ?? errors.item?.root?.message}
              onChange={(value, item) => {
                field.onChange(value)
                if (!item) return
                setValue("quantity", asText(item.lastPurchase?.quantity ?? 1))
                setValue("unit", item.lastPurchase?.unit ?? item.defaultUnit)
              }}
              data-cy="add-item-name"
            />
          )}
        />
        <Input label="How many" inputMode="decimal" autoComplete="off" {...register("quantity")} error={errors.quantity?.message} data-cy="add-item-quantity" />
        <UnitSelect {...register("unit")} error={errors.unit?.message} data-cy="add-item-unit" />
        <Button type="submit" className="mt-6.5" loading={add.loading} icon={<Plus className="size-4.5" aria-hidden />} data-cy="add-item-submit">
          Add
        </Button>
      </div>
      {(isNew || !(toNumber(quantity) > 0)) && (
        <AmountHelp
          name={item.name}
          onPick={(n, unit) => {
            setValue("quantity", asText(n), { shouldValidate: true })
            setValue("unit", unit, { shouldValidate: true })
          }}
        />
      )}
      <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} className="mt-2 inline-flex h-9 items-center gap-1 text-sm font-medium text-fg-muted hover:text-fg" data-cy="add-item-more">
        <ChevronDown className={cn("size-4 transition-transform", more && "rotate-180")} aria-hidden />
        Priority, category and notes
      </button>
      {more && (
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          <Select label="Priority" options={options(PRIORITY_LABELS)} {...register("priority")} data-cy="add-item-priority" />
          <CategorySelect {...register("categoryId")} disabled={!isNew} hint={isNew ? undefined : "Already set for this item."} data-cy="add-item-category" />
          <Input label="Note" placeholder="e.g. the ripe ones" {...register("note")} error={errors.note?.message} data-cy="add-item-note" />
        </div>
      )}
    </form>
  )
}
