import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"
import { useTripActions } from "../../hooks/useTrips"
import type { Trip, TripServiceCharge } from "../../types/trip.types"
import { asText, nameField, noteField, optionalMoneyField } from "../../utils/formSchemas"
import { currencySymbol } from "../../utils/money"
import { formatQuantity } from "../../utils/units"
import { Button } from "../shared/Button"
import { Checkbox, Input, Textarea } from "../shared/Field"
import { Modal } from "../shared/Modal"

/** Mirrors the backend addServiceSchema. */
const schema = z.object({ name: nameField(1, 60), description: noteField(300), totalPrice: optionalMoneyField, tripItemIds: z.array(z.string()).min(1, "Tick at least one item") })
interface Props {
  trip: Trip
  /** Set when changing one that is already on the trip. */
  service?: TripServiceCharge | null
  open: boolean
  onClose: () => void
}
/** Work paid for at the market, like grinding pepper: one price for one item or for several together. */
export function TripServiceDialog({ trip, service = null, open, onClose }: Props) {
  return (
    <Modal open={open} onClose={onClose} title={service ? `Edit ${service.name}` : "Add grinding or another service"} description="It counts in what you spent on the trip, but not in the price of the items." data-cy="trip-service-dialog">
      <Fields trip={trip} service={service} onClose={onClose} />
    </Modal>
  )
}
function Fields({ trip, service, onClose }: { trip: Trip; service: TripServiceCharge | null; onClose: () => void }) {
  const { saveService, removeService } = useTripActions(trip.id)
  const { register, control, handleSubmit, formState } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: service?.name ?? "Grinding", description: service?.description ?? "", totalPrice: asText(service?.totalPrice), tripItemIds: service?.tripItemIds ?? [] },
  })
  const { errors } = formState
  const items = trip.items.filter((i) => !i.voidedAt || service?.tripItemIds.includes(i.id))
  const submit = handleSubmit((input) => saveService.run({ id: service?.id, input }, { onSuccess: onClose }))
  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
      <Input label="What was done?" placeholder="e.g. Grinding, peeling, cutting" autoComplete="off" {...register("name")} error={errors.name?.message} data-cy="service-name" />
      <Controller
        control={control}
        name="tripItemIds"
        render={({ field }) => (
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-fg">To which items?</legend>
            <div className="max-h-56 overflow-y-auto rounded-xl border border-line px-3.5 py-1.5">
              {items.map((i) => (
                <Checkbox
                  key={i.id}
                  label={i.name}
                  hint={[formatQuantity(i.quantity, i.unit), i.description].filter(Boolean).join(", ")}
                  checked={field.value.includes(i.id)}
                  onChange={(e) => field.onChange(e.target.checked ? [...field.value, i.id] : field.value.filter((id) => id !== i.id))}
                  data-cy="service-item"
                />
              ))}
            </div>
            {errors.tripItemIds && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
                {errors.tripItemIds.message}
              </p>
            )}
          </fieldset>
        )}
      />
      <Input
        label="Total paid"
        hint="One price for all the items ticked. Leave blank if you don't remember."
        prefix={currencySymbol(trip.currency)}
        inputMode="decimal"
        autoComplete="off"
        {...register("totalPrice")}
        error={errors.totalPrice?.message}
        data-cy="service-price"
      />
      <Textarea label="Description (optional)" rows={2} placeholder="What each one cost, e.g. pepper 500, crayfish 700" {...register("description")} error={errors.description?.message} data-cy="service-description" />
      <Button type="submit" className="w-full" loading={saveService.loading} data-cy="service-save">
        {service ? "Save changes" : "Add to trip"}
      </Button>
      {service && (
        <Button variant="ghost" className="w-full" loading={removeService.loading} onClick={() => removeService.run(service.id, { onSuccess: onClose })} data-cy="service-remove">
          Take it off this trip
        </Button>
      )}
    </form>
  )
}
