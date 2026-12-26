import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useTripActions } from "../../hooks/useTrips"
import type { TripItem } from "../../types/trip.types"
import { amountField, asText, noteField, optionalMoneyField, unitField } from "../../utils/formSchemas"
import { currencySymbol } from "../../utils/money"
import { Alert } from "../shared/Alert"
import { Button } from "../shared/Button"
import { Checkbox, Input } from "../shared/Field"
import { Modal } from "../shared/Modal"
import { UnitSelect } from "../shared/Pickers"

/** Mirrors the backend correctTripItemSchema. */
const schema = z.object({ quantity: amountField, unit: unitField, totalPrice: optionalMoneyField, voided: z.boolean(), reason: noteField(300) })
interface Props {
  tripId: string
  currency: string
  item: TripItem | null
  onClose: () => void
}
export function CorrectItemDialog({ item, onClose, ...rest }: Props) {
  return (
    <Modal open={item !== null} onClose={onClose} title={`Correct ${item?.name ?? "item"}`} description="What you first recorded is kept beside the correction." data-cy="correct-item-dialog">
      {item && <Fields item={item} onClose={onClose} {...rest} />}
    </Modal>
  )
}
function Fields({ tripId, currency, item, onClose }: Props & { item: TripItem }) {
  const { correctItem } = useTripActions(tripId)
  const { register, handleSubmit, formState } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { quantity: asText(item.quantity), unit: item.unit, totalPrice: asText(item.totalPrice), voided: item.voidedAt !== null, reason: "" },
  })
  const { errors } = formState
  const submit = handleSubmit((input) => correctItem.run({ itemId: item.id, input }, { onSuccess: onClose }))
  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Amount" inputMode="decimal" {...register("quantity")} error={errors.quantity?.message} data-cy="correct-quantity" />
        <UnitSelect {...register("unit")} data-cy="correct-unit" />
      </div>
      <Input label="Total paid" prefix={currencySymbol(currency)} inputMode="decimal" {...register("totalPrice")} error={errors.totalPrice?.message} data-cy="correct-price" />
      <Checkbox label="This shouldn't be on the trip" hint="It stays visible, crossed out, and stops counting in totals and prices." {...register("voided")} data-cy="correct-void" />
      <Input label="Why? (optional)" placeholder="e.g. typed one zero too many" {...register("reason")} error={errors.reason?.message} data-cy="correct-reason" />
      {item.stockedAt && <Alert>This item is already in your household stock, and correcting the trip won't change that. Adjust the stock separately if you need to.</Alert>}
      <Button type="submit" className="w-full" loading={correctItem.loading} data-cy="correct-save">
        Save correction
      </Button>
    </form>
  )
}
