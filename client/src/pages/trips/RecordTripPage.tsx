import { zodResolver } from "@hookform/resolvers/zod"
import { Plus, Trash2 } from "lucide-react"
import { useRef, useState } from "react"
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form"
import { useNavigate } from "react-router-dom"
import { z } from "zod"
import { AmountHelp } from "../../components/ai/AmountHelp"
import { AiFieldMark } from "../../components/ai/AiFieldMark"
import { ReceiptReader } from "../../components/ai/ReceiptReader"
import { Button, IconButton } from "../../components/shared/Button"
import { Input, Textarea } from "../../components/shared/Field"
import { ItemPicker } from "../../components/shared/ItemPicker"
import { Page, PageHeader, Section, StickyActions } from "../../components/shared/Layout"
import { MarketSelect, UnitSelect } from "../../components/shared/Pickers"
import { UnsavedChangesGuard } from "../../components/shared/UnsavedChangesGuard"
import { useAuth } from "../../contexts/AuthContext"
import { ItemPhotoField } from "../../components/trips/ItemPhotoField"
import { useCreateTrip } from "../../hooks/useTrips"
import type { ReceiptDraft } from "../../types/ai.types"
import { type AiMarks, mergeReceipt, rowKey, rowValue } from "../../utils/aiDraft"
import { todayIn } from "../../utils/formatDate"
import { amountField, asText, itemField, noteField, optionalMoneyField, toNumber, unitField } from "../../utils/formSchemas"
import { plural } from "../../utils/labels"
import { currencySymbol, formatMoney } from "../../utils/money"
import type { ItemPhoto } from "../../utils/photo"
import { formatQuantity } from "../../utils/units"

/** Mirrors the backend createTripSchema. */
const schema = z.object({
  marketId: z.string().min(1, "Choose where you shopped"),
  shoppedOn: z.string().min(1, "Choose a date"),
  notes: noteField(1000),
  items: z
    .array(z.object({ item: itemField, description: noteField(300), quantity: amountField, unit: unitField, totalPrice: optionalMoneyField, photo: z.custom<ItemPhoto | null>() }))
    .min(1, "Add at least one item")
    .max(200),
})
type Values = z.input<typeof schema>
const BLANK: Values["items"][number] = { item: { name: "" }, description: "", quantity: "1", unit: "piece", totalPrice: "", photo: null }

type Line = Values["items"][number]
/** A new item, or one with no number yet: the rows where someone may not know what to put. */
const unsettled = ({ item, quantity }: Line) => !item.itemId || !(toNumber(quantity) > 0)
/** Reads the row back, so it is clear what the number and unit mean together. */
function LineInWords({ line, currency }: { line: Line; currency: string }) {
  const [quantity, price] = [toNumber(line.quantity), toNumber(line.totalPrice)]
  if (!line.item.name.trim() || !(quantity > 0) || !(price > 0)) return null
  return (
    <p className="mt-2.5 text-xs break-words text-fg-muted" data-cy="trip-line-words">
      {formatQuantity(quantity, line.unit)} of {line.item.name.trim()} for {formatMoney(price, currency)} in all
    </p>
  )
}

/** For shopping done without a list, or before the app. */
export default function RecordTripPage() {
  const { currency, timeZone } = useAuth()
  const navigate = useNavigate()
  const create = useCreateTrip()
  const saved = useRef(false)
  const today = todayIn(timeZone)
  const { register, control, handleSubmit, formState, getValues, setValue } = useForm<Values, unknown, z.output<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { marketId: "", shoppedOn: today, notes: "", items: [BLANK] } })
  const { errors, isDirty } = formState
  const { fields, append, remove, replace } = useFieldArray({ control, name: "items" })
  const lines = useWatch({ control, name: "items" })
  const [marketId, shoppedOn] = useWatch({ control, name: ["marketId", "shoppedOn"] })
  /** How many photos are still being shrunk. */
  const [preparing, setPreparing] = useState(0)
  const [marks, setMarks] = useState<AiMarks>({})
  /** The form as it was before a receipt was read into it. */
  const [original, setOriginal] = useState<Values | null>(null)
  const total = lines.reduce((sum, i) => sum + (toNumber(i.totalPrice) || 0), 0)
  const fill = (v: Values, next: AiMarks) => {
    for (const field of ["marketId", "shoppedOn"] as const) setValue(field, v[field], { shouldDirty: true, shouldValidate: Boolean(v[field]) })
    replace(v.items)
    setMarks(next)
  }
  const onRead = (draft: ReceiptDraft) => {
    const typed = getValues()
    const { values, marks: added } = mergeReceipt(typed, draft)
    setOriginal((o) => o ?? typed)
    fill(values, { ...marks, ...added })
  }
  const onUndo = () => {
    if (original) fill(original, {})
    setOriginal(null)
  }
  const save = (v: z.output<typeof schema>) =>
    create.run(
      { ...v, items: v.items.map(({ item, photo: _photo, ...rest }) => ({ ...(item.itemId ? { itemId: item.itemId } : { name: item.name }), ...rest })), photos: v.items.map((i) => i.photo) },
      {
        onSuccess: (r) => {
          saved.current = true
          void navigate(`/history/${r.id}/stock`, { replace: true })
        },
      },
    )
  return (
    <Page narrow>
      <PageHeader back={{ to: "/history", label: "Shopping history" }} title="Record a shopping trip" description="What you bought and what you paid. Next, you'll confirm what reached home." />
      <form onSubmit={(e) => void handleSubmit(save)(e)} noValidate>
        <ReceiptReader currency={currency} onRead={onRead} onUndo={onUndo} />
        <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
          <div>
            <Controller control={control} name="marketId" render={({ field }) => <MarketSelect value={field.value} onChange={field.onChange} creatable error={errors.marketId?.message} data-cy="trip-market" />} />
            <AiFieldMark mark={marks.marketId} value={marketId} />
          </div>
          <div>
            <Input label="Date" type="date" max={today} {...register("shoppedOn")} error={errors.shoppedOn?.message} data-cy="trip-date" />
            <AiFieldMark mark={marks.shoppedOn} value={shoppedOn} />
          </div>
        </div>
        <Section title="Items" className="mt-7">
          <ul className="space-y-3">
            {fields.map((f, i) => {
              const error = errors.items?.[i]
              return (
                <li key={f.id} className="rounded-2xl border border-line bg-surface p-4 shadow-card" data-cy="trip-line">
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.3fr)] items-start gap-2.5 md:grid-cols-[minmax(0,2fr)_5.5rem_7.5rem_9rem_auto]">
                    <div className="col-span-3 flex items-start gap-1 md:contents">
                      <Controller
                        control={control}
                        name={`items.${i}.item`}
                        render={({ field }) => (
                          <ItemPicker
                            label="Item"
                            className="flex-1"
                            value={field.value}
                            error={error?.item?.message ?? error?.item?.name?.message ?? error?.item?.root?.message}
                            onChange={(value, known) => {
                              field.onChange(value)
                              if (known) setValue(`items.${i}.unit`, known.lastPurchase?.unit ?? known.defaultUnit)
                            }}
                            data-cy="trip-item"
                          />
                        )}
                      />
                      <IconButton label="Remove item" className="mt-7 md:order-last" disabled={fields.length === 1} onClick={() => remove(i)} data-cy="trip-line-remove">
                        <Trash2 className="size-5" aria-hidden />
                      </IconButton>
                    </div>
                    <Input label="How many" inputMode="decimal" autoComplete="off" {...register(`items.${i}.quantity`)} error={error?.quantity?.message} data-cy="trip-quantity" />
                    <UnitSelect {...register(`items.${i}.unit`)} error={error?.unit?.message} data-cy="trip-unit" />
                    <Input label="Total paid" prefix={currencySymbol(currency)} inputMode="decimal" autoComplete="off" {...register(`items.${i}.totalPrice`)} error={error?.totalPrice?.message} data-cy="trip-price" />
                    <Input
                      label="Description (optional)"
                      placeholder="e.g. long grain, foreign"
                      autoComplete="off"
                      className="col-span-full md:order-last"
                      {...register(`items.${i}.description`)}
                      error={error?.description?.message}
                      data-cy="trip-description"
                    />
                    <Controller
                      control={control}
                      name={`items.${i}.photo`}
                      render={({ field }) => <ItemPhotoField value={field.value} onChange={field.onChange} onBusy={(busy) => setPreparing((n) => n + (busy ? 1 : -1))} className="col-span-full md:order-last" data-cy="trip-photo" />}
                    />
                  </div>
                  {lines[i] && <LineInWords line={lines[i]} currency={currency} />}
                  {lines[i] && unsettled(lines[i]) && (
                    <AmountHelp
                      name={lines[i].item.name}
                      onPick={(quantity, unit) => {
                        setValue(`items.${i}.quantity`, asText(quantity), { shouldDirty: true, shouldValidate: true })
                        setValue(`items.${i}.unit`, unit, { shouldDirty: true, shouldValidate: true })
                      }}
                    />
                  )}
                  {lines[i] && <AiFieldMark mark={marks[rowKey(lines[i])]} value={rowValue(lines[i])} />}
                </li>
              )
            })}
          </ul>
          <Button variant="secondary" className="mt-3 w-full sm:w-auto" onClick={() => append(BLANK)} icon={<Plus className="size-4.5" aria-hidden />} data-cy="trip-add-line">
            Add another item
          </Button>
        </Section>
        <Textarea label="Notes (optional)" rows={2} className="mt-6" {...register("notes")} error={errors.notes?.message} data-cy="trip-notes" />
        <StickyActions>
          <div className="min-w-0 sm:mr-auto">
            <p className="text-xs text-fg-muted">{plural(fields.length, "item")}</p>
            <p className="truncate font-display text-xl font-semibold">{formatMoney(total, currency)}</p>
          </div>
          <Button type="submit" loading={create.loading} disabled={preparing > 0} data-cy="trip-save">
            Save trip
          </Button>
        </StickyActions>
        <UnsavedChangesGuard when={() => isDirty && !saved.current} />
      </form>
    </Page>
  )
}
