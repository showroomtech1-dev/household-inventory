import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"
import { z } from "zod"
import { useInventoryActions } from "../../hooks/useInventory"
import type { InventoryItem } from "../../types/inventory.types"
import { amountField, asText, itemField, noteField, optionalId, optionalStockField, stockField, unitField } from "../../utils/formSchemas"
import { compatibleUnits } from "../../utils/units"
import { Alert } from "../shared/Alert"
import { Button } from "../shared/Button"
import { Input, Textarea } from "../shared/Field"
import { ItemPicker } from "../shared/ItemPicker"
import { Modal } from "../shared/Modal"
import { CategorySelect, UnitSelect } from "../shared/Pickers"

/** Mirrors the backend addInventorySchema and updateInventorySchema. */
const schema = z.object({ item: itemField, categoryId: optionalId, quantity: stockField, unit: unitField, minQuantity: optionalStockField, note: noteField(300) })
type Values = z.input<typeof schema>

interface Props {
  open: boolean
  item?: InventoryItem | null
  onClose: () => void
}
export function StockForm({ open, item, onClose }: Props) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? `Edit ${item.name}` : "Add a household item"}
      description={item ? "Change the amount here to correct a mistake. The correction is kept in its history." : "Something you keep at home and want to track."}
      data-cy="stock-dialog"
    >
      <Fields item={item} onClose={onClose} />
    </Modal>
  )
}

function Fields({ item, onClose }: Omit<Props, "open">) {
  const { add, update } = useInventoryActions()
  const { register, control, handleSubmit, formState, setValue } = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      item: item ? { itemId: item.itemId, name: item.name } : { name: "" },
      categoryId: item?.categoryId ?? "",
      quantity: asText(item?.quantity),
      unit: item?.unit ?? "piece",
      minQuantity: asText(item?.minQuantity),
      note: item?.note ?? "",
    },
  })
  const { errors } = formState
  const picked = useWatch({ control, name: "item" })
  const submit = handleSubmit(({ item: ref, categoryId, ...v }) => {
    if (item) update.run({ id: item.id, input: { ...v, name: ref.name, categoryId } }, { onSuccess: onClose })
    else add.run({ ...v, ...(ref.itemId ? { itemId: ref.itemId } : { name: ref.name, categoryId }) }, { onSuccess: onClose })
  })
  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
      {item ? (
        <Input label="Name" {...register("item.name")} error={errors.item?.name?.message ?? errors.item?.message} data-cy="stock-name" />
      ) : (
        <Controller
          control={control}
          name="item"
          render={({ field }) => (
            <ItemPicker
              label="Item"
              value={field.value}
              error={errors.item?.message ?? errors.item?.name?.message ?? errors.item?.root?.message}
              onChange={(value, known) => {
                field.onChange(value)
                if (!known) return
                setValue("unit", known.defaultUnit)
                setValue("categoryId", known.categoryId ?? "")
              }}
              data-cy="stock-name"
            />
          )}
        />
      )}
      {(item || !picked.itemId) && <CategorySelect {...register("categoryId")} data-cy="stock-category" />}
      <div className="grid grid-cols-2 gap-3">
        <Input label="How much is left?" inputMode="decimal" autoComplete="off" {...register("quantity")} error={errors.quantity?.message} data-cy="stock-quantity" />
        <UnitSelect {...register("unit")} error={errors.unit?.message} data-cy="stock-unit" />
      </div>
      <Input
        label="Tell me when it falls to (optional)"
        inputMode="decimal"
        autoComplete="off"
        hint="It's marked as running low at this amount or less. Use the same unit."
        {...register("minQuantity")}
        error={errors.minQuantity?.message}
        data-cy="stock-minimum"
      />
      <Textarea label="Note (optional)" rows={2} placeholder="e.g. in the store cupboard" {...register("note")} error={errors.note?.message} data-cy="stock-note" />
      <Button type="submit" className="w-full" loading={add.loading || update.loading} data-cy="stock-save">
        {item ? "Save changes" : "Add to household stock"}
      </Button>
    </form>
  )
}

/** Adding to stock, or recording what was used. */
const adjustSchema = z.object({ quantity: amountField, unit: unitField, note: noteField(300) })
export function AdjustForm({ item, mode, onDone }: { item: InventoryItem; mode: "add" | "use"; onDone: () => void }) {
  const { adjust } = useInventoryActions()
  const { register, handleSubmit, formState } = useForm<z.input<typeof adjustSchema>, unknown, z.output<typeof adjustSchema>>({ resolver: zodResolver(adjustSchema), defaultValues: { quantity: "", unit: item.unit, note: "" } })
  const { errors } = formState
  const submit = handleSubmit((v) => adjust.run({ id: item.id, input: { mode, ...v } }, { onSuccess: onDone }))
  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
      <div className="grid grid-cols-2 gap-3">
        <Input label={mode === "add" ? "How much came in?" : "How much was used?"} inputMode="decimal" autoComplete="off" {...register("quantity")} error={errors.quantity?.message} data-cy="adjust-quantity" />
        <UnitSelect units={compatibleUnits(item.unit)} {...register("unit")} data-cy="adjust-unit" />
      </div>
      <Input label="Note (optional)" placeholder={mode === "add" ? "e.g. a gift from Mama" : "e.g. Sunday jollof"} {...register("note")} error={errors.note?.message} data-cy="adjust-note" />
      {mode === "add" && <Alert>If you bought it, record a shopping trip instead, so the price is kept too.</Alert>}
      <Button type="submit" className="w-full" loading={adjust.loading} data-cy="adjust-save">
        {mode === "add" ? "Add to stock" : "Record use"}
      </Button>
    </form>
  )
}
