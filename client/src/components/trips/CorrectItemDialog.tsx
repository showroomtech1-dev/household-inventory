import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"
import { useTripActions } from "../../hooks/useTrips"
import type { TripItem } from "../../types/trip.types"
import { amountField, asText, itemField, noteField, optionalMoneyField, unitField } from "../../utils/formSchemas"
import { currencySymbol } from "../../utils/money"
import type { ItemPhoto } from "../../utils/photo"
import { Alert } from "../shared/Alert"
import { Button } from "../shared/Button"
import { Checkbox, Input } from "../shared/Field"
import { ItemPicker } from "../shared/ItemPicker"
import { Modal } from "../shared/Modal"
import { UnitSelect } from "../shared/Pickers"
import { ItemPhotoField } from "./ItemPhotoField"

/** Mirrors the backend correctTripItemSchema. */
const schema = z.object({ item: itemField, description: noteField(300), quantity: amountField, unit: unitField, totalPrice: optionalMoneyField, voided: z.boolean(), reason: noteField(300) })
interface Props {
  tripId: string
  currency: string
  item: TripItem | null
  onClose: () => void
  onSaved?: (itemId: string) => void
}
export function CorrectItemDialog({ item, onClose, ...rest }: Props) {
  return (
    <Modal open={item !== null} onClose={onClose} title={`Correct ${item?.name ?? "item"}`} description="What you first recorded is kept beside the correction." data-cy="correct-item-dialog">
      {item && <Fields item={item} onClose={onClose} {...rest} />}
    </Modal>
  )
}
function Fields({ tripId, currency, item, onClose, onSaved }: Props & { item: TripItem }) {
  const { correctItem } = useTripActions(tripId)
  const [photo, setPhoto] = useState<ItemPhoto | null | undefined>(undefined)
  const [preparing, setPreparing] = useState(false)
  const { register, control, handleSubmit, formState } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { item: { itemId: item.itemId, name: item.name }, description: item.description ?? "", quantity: asText(item.quantity), unit: item.unit, totalPrice: asText(item.totalPrice), voided: item.voidedAt !== null, reason: "" },
  })
  const { errors } = formState
  const submit = handleSubmit(({ item: ref, ...rest }) => {
    const swap = ref.itemId === item.itemId ? {} : { item: ref.itemId ? { itemId: ref.itemId } : { name: ref.name } }
    correctItem.run(
      { itemId: item.id, input: { ...rest, ...swap }, photo },
      {
        onSuccess: () => {
          onSaved?.(item.id)
          onClose()
        },
      },
    )
  })
  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
      {!item.stockedAt && (
        <Controller
          control={control}
          name="item"
          render={({ field }) => <ItemPicker label="Item" value={field.value} onChange={field.onChange} error={errors.item?.message ?? errors.item?.name?.message ?? errors.item?.root?.message} data-cy="correct-item" />}
        />
      )}
      <Input label="Description (optional)" placeholder="e.g. long grain, foreign" autoComplete="off" {...register("description")} error={errors.description?.message} data-cy="correct-description" />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Amount" inputMode="decimal" {...register("quantity")} error={errors.quantity?.message} data-cy="correct-quantity" />
        <UnitSelect {...register("unit")} data-cy="correct-unit" />
      </div>
      <Input label="Total paid" prefix={currencySymbol(currency)} inputMode="decimal" {...register("totalPrice")} error={errors.totalPrice?.message} data-cy="correct-price" />
      <ItemPhotoField value={photo} saved={item.photo?.thumbnail} onChange={setPhoto} onBusy={setPreparing} data-cy="correct-photo" />
      <Checkbox label="This shouldn't be on the trip" hint="It stays visible, crossed out, and stops counting in totals and prices." {...register("voided")} data-cy="correct-void" />
      <Input label="Why? (optional)" placeholder="e.g. typed one zero too many" {...register("reason")} error={errors.reason?.message} data-cy="correct-reason" />
      {item.stockedAt && <Alert>This item is already in your household stock, and correcting the trip won't change that. Adjust the stock separately if you need to.</Alert>}
      <Button type="submit" className="w-full" loading={correctItem.loading} disabled={preparing} data-cy="correct-save">
        Save correction
      </Button>
    </form>
  )
}
