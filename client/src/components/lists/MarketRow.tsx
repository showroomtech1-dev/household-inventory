import { memo } from "react"
import type { PurchaseInput, ShoppingListItem } from "../../types/list.types"
import { cn } from "../../utils/cn"
import { formatDay } from "../../utils/formatDate"
import { formatMoney } from "../../utils/money"
import { formatQuantity } from "../../utils/units"
import { Badge } from "../shared/Display"
import { LastReviewText } from "./LastReviewText"
import { Tick } from "./ListItemRow"
import { PurchaseEditor } from "./PurchaseEditor"

interface Props {
  item: ShoppingListItem
  currency: string
  open: boolean
  onTick: (item: ShoppingListItem, purchased: boolean) => void
  onOpen: (id: string | null) => void
  onSave: (id: string, input: PurchaseInput) => void
}
/** Sized for a thumb: the whole left edge ticks, the rest opens the price. */
export const MarketRow = memo(({ item, currency, open, onTick, onOpen, onSave }: Props) => {
  const bought = item.purchasedAt !== null
  const last = item.lastPurchase
  const quantity = bought ? formatQuantity(item.purchasedQuantity ?? item.quantity, item.purchasedUnit ?? item.unit) : formatQuantity(item.quantity, item.unit)
  return (
    <li className={cn("overflow-hidden rounded-2xl border bg-surface transition-colors", open ? "border-brand" : "border-line", bought && !open && "bg-subtle")} data-cy="market-row">
      <div className="flex items-center">
        <Tick large checked={bought} label={bought ? `${item.name}, bought. Put it back` : `Mark ${item.name} as bought`} onChange={(v) => onTick(item, v)} />
        <button type="button" onClick={() => (bought ? onOpen(open ? null : item.id) : onTick(item, true))} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2.5 pr-4 text-left" data-cy="market-row-open">
          <span className="min-w-0 flex-1">
            <span className={cn("block text-lg leading-snug font-semibold break-words", bought ? "text-fg-muted" : "text-fg")}>{item.name}</span>
            <span className="block text-sm text-fg-muted">
              {quantity}
              {item.note && `, ${item.note}`}
            </span>
            {!bought && last?.totalPrice != null && (
              <span className="block text-xs text-fg-subtle">
                Last {formatMoney(last.totalPrice, currency)} for {formatQuantity(last.quantity, last.unit)}, {formatDay(last.purchasedOn, "d MMM")}
              </span>
            )}
            {!bought && item.lastReview && <LastReviewText review={item.lastReview} />}
          </span>
          {bought ? (
            <span className={cn("shrink-0 font-semibold", item.totalPrice === null ? "text-sm text-link" : "text-base text-fg")}>{item.totalPrice === null ? "Add price" : formatMoney(item.totalPrice, currency)}</span>
          ) : (
            item.priority === "high" && <Badge tone="brand">Must buy</Badge>
          )}
        </button>
      </div>
      {open && (
        <div className="border-t border-line p-4">
          <PurchaseEditor
            item={item}
            focusPrice
            onSave={(input) => {
              onSave(item.id, input)
              onOpen(null)
            }}
          />
        </div>
      )}
    </li>
  )
})
MarketRow.displayName = "MarketRow"
