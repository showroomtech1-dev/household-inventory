import { Check, Pencil, Trash2 } from "lucide-react"
import { memo } from "react"
import type { ShoppingListItem } from "../../types/list.types"
import { cn } from "../../utils/cn"
import { formatDay } from "../../utils/formatDate"
import { SOURCE_LABELS, STOCK_LABELS } from "../../utils/labels"
import { formatMoney } from "../../utils/money"
import { formatQuantity } from "../../utils/units"
import { Badge } from "../shared/Display"
import { Menu } from "../shared/Menu"
import { LastReviewText } from "./LastReviewText"

interface TickProps {
  checked: boolean
  label: string
  onChange: (checked: boolean) => void
  disabled?: boolean
  large?: boolean
}
export function Tick({ checked, label, onChange, disabled, large }: TickProps) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)} className={cn("grid shrink-0 place-items-center", large ? "size-16" : "size-12")} data-cy="tick">
      <span className={cn("grid place-items-center rounded-xl border-2 transition-colors", large ? "size-10" : "size-7", checked ? "border-success bg-success text-surface" : "border-control bg-surface")}>
        {checked && <Check className={large ? "size-7" : "size-5"} strokeWidth={3} aria-hidden />}
      </span>
    </button>
  )
}

interface Props {
  item: ShoppingListItem
  currency: string
  readOnly?: boolean
  /** Editing and removing. Ticking and pricing are open to everyone. */
  editable: boolean
  onTick: (item: ShoppingListItem, purchased: boolean) => void
  onPrice: (item: ShoppingListItem) => void
  onEdit: (item: ShoppingListItem) => void
  onRemove: (item: ShoppingListItem) => void
}
export const ListItemRow = memo(({ item, currency, readOnly, editable, onTick, onPrice, onEdit, onRemove }: Props) => {
  const bought = item.purchasedAt !== null
  const quantity = bought ? formatQuantity(item.purchasedQuantity ?? item.quantity, item.purchasedUnit ?? item.unit) : formatQuantity(item.quantity, item.unit)
  const last = item.lastPurchase
  return (
    <li className="flex items-start gap-1 py-1.5 pr-1.5 pl-1" data-cy="list-item">
      <Tick checked={bought} disabled={readOnly} label={bought ? `${item.name}, bought. Put it back on the list` : `Mark ${item.name} as bought`} onChange={(v) => onTick(item, v)} />
      <div className="min-w-0 flex-1 py-2">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={cn("font-semibold text-fg", bought && "text-fg-muted line-through decoration-1")}>{item.name}</span>
          <span className="text-sm text-fg-muted">{quantity}</span>
          {item.priority === "high" && !bought && <Badge tone="brand">Must buy</Badge>}
        </p>
        {item.note && <p className="mt-0.5 text-sm text-fg-muted">{item.note}</p>}
        {!bought && (
          <p className="mt-0.5 text-xs text-fg-subtle">
            {[
              item.source !== "manual" && SOURCE_LABELS[item.source],
              item.stock && (item.stock.status === "finished" ? STOCK_LABELS.finished + " at home" : `${formatQuantity(item.stock.quantity, item.stock.unit)} at home`),
              last?.totalPrice != null && `${formatMoney(last.totalPrice, currency)} for ${formatQuantity(last.quantity, last.unit)} on ${formatDay(last.purchasedOn, "d MMM")}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}
        {!bought && item.lastReview && <LastReviewText review={item.lastReview} />}
      </div>
      {bought && (
        <button type="button" disabled={readOnly} onClick={() => onPrice(item)} className="mt-1 h-10 shrink-0 rounded-lg px-2.5 text-sm font-semibold text-link enabled:hover:bg-subtle disabled:text-fg" data-cy="item-price">
          {item.totalPrice === null ? (readOnly ? "No price" : "Add price") : formatMoney(item.totalPrice, currency)}
        </button>
      )}
      {!readOnly && editable && (
        <Menu
          label={`Options for ${item.name}`}
          items={[
            { label: "Edit", icon: <Pencil aria-hidden />, onSelect: () => onEdit(item), "data-cy": "item-edit" },
            { label: "Remove from list", icon: <Trash2 aria-hidden />, onSelect: () => onRemove(item), destructive: true, "data-cy": "item-remove" },
          ]}
        />
      )}
    </li>
  )
})
ListItemRow.displayName = "ListItemRow"
