import { Link } from "react-router-dom"
import { useAuth } from "../../contexts/AuthContext"
import type { PriceSummary } from "../../types/price.types"
import { formatDay } from "../../utils/formatDate"
import { formatMoney } from "../../utils/money"
import { PriceChangeText } from "../shared/Display"
import { RowList } from "../shared/Layout"

export function PriceChangeList({ items, label = "Recent price changes" }: { items: PriceSummary[]; label?: string }) {
  const { currency } = useAuth()
  return (
    <RowList aria-label={label}>
      {items.map((p) => (
        <li key={`${p.itemId}-${p.baseUnit}`}>
          <Link to={`/prices/${p.itemId}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-subtle" data-cy="price-change">
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-fg">{p.name}</span>
              <span className="block truncate text-xs text-fg-muted">
                {p.marketName}, {formatDay(p.purchasedOn, "d MMM")}
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className="block text-sm font-semibold text-fg">
                {formatMoney(p.latest, currency)} <span className="font-normal text-fg-muted">/ {p.baseUnit}</span>
              </span>
              <PriceChangeText change={p.change} currency={currency} showAmount={false} />
            </span>
          </Link>
        </li>
      ))}
    </RowList>
  )
}
