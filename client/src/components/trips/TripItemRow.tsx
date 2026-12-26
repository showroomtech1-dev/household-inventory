import { CircleCheck, Pencil } from "lucide-react"
import { memo } from "react"
import type { TripItem } from "../../types/trip.types"
import { cn } from "../../utils/cn"
import { formatMoney } from "../../utils/money"
import { formatQuantity } from "../../utils/units"
import { IconButton } from "../shared/Button"

interface Props {
  item: TripItem
  currency: string
  onCorrect: (item: TripItem) => void
}
export const TripItemRow = memo(({ item, currency, onCorrect }: Props) => {
  const voided = item.voidedAt !== null
  const first = item.original
  return (
    <li className="flex items-start gap-2 py-3 pr-2 pl-4" data-cy="trip-item">
      <div className="min-w-0 flex-1">
        <p className={cn("font-semibold break-words text-fg", voided && "text-fg-muted line-through")}>{item.name}</p>
        {item.description && <p className="text-sm break-words text-fg-muted">{item.description}</p>}
        <p className="text-sm text-fg-muted">
          {formatQuantity(item.quantity, item.unit)}
          {item.unitPrice !== null && item.quantity !== 1 && `, ${formatMoney(item.unitPrice, currency)} per ${item.unit}`}
        </p>
        {first && (
          <p className="text-xs text-fg-subtle">
            First recorded as {formatQuantity(first.quantity, first.unit)}
            {first.totalPrice === null ? " with no price" : ` for ${formatMoney(first.totalPrice, currency)}`}
          </p>
        )}
        {voided && <p className="text-xs font-semibold text-danger">Taken off this trip</p>}
        {item.stockedAt && !voided && (
          <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-success">
            <CircleCheck className="size-3.5" aria-hidden /> In household stock
          </p>
        )}
      </div>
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
