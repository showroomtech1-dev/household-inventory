import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useReviewItem } from "../../hooks/useTrips"
import type { DayItem } from "../../types/trip.types"
import { formatDay } from "../../utils/formatDate"
import { noteField } from "../../utils/formSchemas"
import { formatMoney } from "../../utils/money"
import { formatQuantity } from "../../utils/units"
import { Button } from "../shared/Button"
import { PriceChangeText } from "../shared/Display"
import { Input } from "../shared/Field"
import { ItemPhotoButton } from "./ItemPhotoButton"
import { RatingButtons } from "./Rating"

/** Mirrors the note in the backend reviewItemSchema. */
const schema = z.object({ note: noteField(300) })

function NoteForm({ name, note, saving, onSave }: { name: string; note: string | null; saving: boolean; onSave: (note: string | null) => void }) {
  const { register, handleSubmit, formState } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { note: note ?? "" } })
  return (
    <form onSubmit={(e) => void handleSubmit((v) => onSave(v.note))(e)} noValidate className="flex items-start gap-2">
      <Input hideLabel label={`Note about ${name}`} placeholder="e.g. soft, finished quickly" autoComplete="off" autoFocus className="flex-1" {...register("note")} error={formState.errors.note?.message} data-cy="review-note" />
      <Button type="submit" variant="secondary" loading={saving} data-cy="review-note-save">
        Save
      </Button>
    </form>
  )
}

interface Props {
  date: string
  item: DayItem
  currency: string
  /** Said only when the day had more than one trip. */
  showMarket: boolean
}
/** One bought item: what it cost against last time, and how it turned out. A tap saves. */
export function ReviewRow({ date, item, currency, showMarket }: Props) {
  const save = useReviewItem(date)
  const [writing, setWriting] = useState(false)
  // While it saves, the tap shows straight away.
  const review = save.variables ? save.variables.review : item.review
  const send = (next: DayItem["review"], onSuccess?: () => void) => save.run({ tripId: item.tripId, itemId: item.id, review: next }, { onSuccess })
  const details = [formatQuantity(item.quantity, item.unit), item.description, showMarket && item.marketName].filter(Boolean)
  return (
    <li className="space-y-3 bg-surface p-4" data-cy="review-row">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words text-fg">{item.name}</p>
          <p className="text-sm break-words text-fg-muted">{details.join(" · ")}</p>
          {item.price && (
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-fg-muted">
              <PriceChangeText change={item.price.change} currency={currency} showAmount={false} />
              <span>
                {item.price.change.amount === 0 ? "since" : `from ${formatMoney(Math.round(item.price.previous * 100) / 100, currency)} per ${item.price.baseUnit},`} {formatDay(item.price.previousOn, "d MMM")} at {item.price.previousMarket}
              </span>
            </p>
          )}
        </div>
        <ItemPhotoButton tripId={item.tripId} item={item} />
        <p className={item.totalPrice === null ? "text-sm font-medium text-fg-muted" : "font-semibold text-fg tabular-nums"}>{item.totalPrice === null ? "No price" : formatMoney(item.totalPrice, currency)}</p>
      </div>
      <RatingButtons
        name={item.name}
        value={review?.rating ?? null}
        disabled={save.loading}
        onChange={(rating) => {
          if (!rating) setWriting(false)
          send(rating && { rating, note: review?.note ?? null })
        }}
      />
      {review &&
        (writing ? (
          <NoteForm name={item.name} note={review.note} saving={save.loading} onSave={(note) => send({ rating: review.rating, note }, () => setWriting(false))} />
        ) : (
          <div className="flex items-start justify-between gap-3 text-sm">
            {review.note && <p className="min-w-0 flex-1 py-1 break-words text-fg">{review.note}</p>}
            <button
              type="button"
              onClick={() => setWriting(true)}
              className="-my-1 min-h-9 shrink-0 font-semibold text-link hover:underline"
              aria-label={`${review.note ? "Edit the note" : "Add a note"} about ${item.name}`}
              data-cy="review-note-open"
            >
              {review.note ? "Edit note" : "Add a note"}
            </button>
          </div>
        ))}
    </li>
  )
}
