import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"
import { useTripActions } from "../../hooks/useTrips"
import { amountField, itemField, noteField, optionalMoneyField, unitField } from "../../utils/formSchemas"
import { currencySymbol } from "../../utils/money"
import type { ItemPhoto } from "../../utils/photo"
import { Button } from "../shared/Button"
import { Input } from "../shared/Field"
import { ItemPicker } from "../shared/ItemPicker"
import { Modal } from "../shared/Modal"
import { UnitSelect } from "../shared/Pickers"
import { ItemPhotoField } from "./ItemPhotoField"

/** Mirrors the backend addTripItemSchema. */
const schema = z.object({ item: itemField, description: noteField(300), quantity: amountField, unit: unitField, totalPrice: optionalMoneyField })
interface Props {
  tripId: string
  currency: string
  open: boolean
  onClose: () => void
}
/** For something that was bought but left out when the trip was saved. */
export function AddTripItemDialog({ open, onClose, ...rest }: Props) {
  return (
    <Modal open={open} onClose={onClose} title="Add an item to this trip" description="Something else you bought that day and forgot to record. It counts towards what you spent." data-cy="add-trip-item-dialog">
      <Fields onClose={onClose} {...rest} />
    </Modal>
  )
}
function Fields({ tripId, currency, onClose }: Omit<Props, "open">) {
  const { addItem } = useTripActions(tripId)
  const [photo, setPhoto] = useState<ItemPhoto | null>(null)
  const [preparing, setPreparing] = useState(false)
  const { register, control, handleSubmit, formState, setValue } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { item: { name: "" }, description: "", quantity: "1", unit: "piece", totalPrice: "" },
  })
  const { errors } = formState
  const submit = handleSubmit(({ item, ...v }) => addItem.run({ ...v, photo, ...(item.itemId ? { itemId: item.itemId } : { name: item.name }) }, { onSuccess: onClose }))
  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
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
              if (known) setValue("unit", known.lastPurchase?.unit ?? known.defaultUnit)
            }}
            data-cy="add-trip-item"
          />
        )}
      />
      <Input label="Description (optional)" placeholder="e.g. long grain, foreign" autoComplete="off" {...register("description")} error={errors.description?.message} data-cy="add-trip-item-description" />
      <div className="grid grid-cols-2 gap-3">
        <Input label="How many" inputMode="decimal" autoComplete="off" {...register("quantity")} error={errors.quantity?.message} data-cy="add-trip-item-quantity" />
        <UnitSelect {...register("unit")} error={errors.unit?.message} data-cy="add-trip-item-unit" />
      </div>
      <Input
        label="Total paid"
        hint="Leave blank if you don't remember."
        prefix={currencySymbol(currency)}
        inputMode="decimal"
        autoComplete="off"
        {...register("totalPrice")}
        error={errors.totalPrice?.message}
        data-cy="add-trip-item-price"
      />
      <ItemPhotoField value={photo} onChange={setPhoto} onBusy={setPreparing} data-cy="add-trip-item-photo" />
      <Button type="submit" className="w-full" loading={addItem.loading} disabled={preparing} data-cy="add-trip-item-save">
        Add item
      </Button>
    </form>
  )
}
