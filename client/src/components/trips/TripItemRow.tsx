import { CircleCheck, Pencil } from "lucide-react"
import { memo } from "react"
import type { TripItem } from "../../types/trip.types"
import { cn } from "../../utils/cn"
import { formatMoney } from "../../utils/money"
import { formatQuantity } from "../../utils/units"
import { IconButton } from "../shared/Button"
import { ItemPhotoButton } from "./ItemPhotoButton"
import { RatingText } from "./Rating"

interface Props {
  tripId: string
  item: TripItem
  /** What was done to it at the market, such as "Grinding". */
  work: string
  currency: string
  onCorrect: (item: TripItem) => void
}
export const TripItemRow = memo(({ tripId, item, work, currency, onCorrect }: Props) => {
  const voided = item.voidedAt !== null
  const first = item.original
  const details = [formatQuantity(item.quantity, item.unit) + (item.unitPrice !== null && item.quantity !== 1 ? `, ${formatMoney(item.unitPrice, currency)} per ${item.unit}` : ""), item.description, work].filter(Boolean)
  return (
    <li className="flex items-start gap-2 bg-surface py-2.5 pr-2 pl-4" data-cy="trip-item">
      <div className="min-w-0 flex-1">
        <p className="font-semibold break-words text-fg">
          <span className={cn(voided && "text-fg-muted line-through")}>{item.name}</span>
          {item.stockedAt && !voided && (
            <span title="In household stock">
              <CircleCheck className="ml-1.5 inline size-4 align-[-0.2em] text-success" aria-hidden />
              <span className="sr-only"> In household stock</span>
            </span>
          )}
        </p>
        <p className="text-sm break-words text-fg-muted">{details.join(" · ")}</p>
        {item.review && !voided && (
          <p className="text-sm text-fg-muted">
            <RatingText rating={item.review.rating}>{item.review.note ? `: ${item.review.note}` : undefined}</RatingText>
          </p>
        )}
        {first && (
          <p className="text-xs text-fg-subtle">
            First recorded as {formatQuantity(first.quantity, first.unit)}
            {first.totalPrice === null ? " with no price" : ` for ${formatMoney(first.totalPrice, currency)}`}
          </p>
        )}
        {voided && <p className="text-xs font-semibold text-danger">Taken off this trip</p>}
      </div>
      <ItemPhotoButton tripId={tripId} item={item} />
      <p className={cn("pt-0.5 text-right font-semibold tabular-nums", item.totalPrice === null ? "text-sm font-medium text-fg-muted" : "text-fg", voided && "line-through opacity-60")}>
        {item.totalPrice === null ? "No price" : formatMoney(item.totalPrice, currency)}
      </p>
      <IconButton label={`Correct ${item.name}`} onClick={() => onCorrect(item)} className="-mt-1.5" data-cy="trip-item-correct">
        <Pencil className="size-4.5" aria-hidden />
      </IconButton>
    </li>
  )
})
TripItemRow.displayName = "TripItemRow"
