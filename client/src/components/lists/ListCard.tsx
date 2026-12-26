import { memo } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "../../contexts/AuthContext"
import type { ShoppingListSummary } from "../../types/list.types"
import { formatDate, relativeDay } from "../../utils/formatDate"
import { plural } from "../../utils/labels"
import { formatMoney } from "../../utils/money"
import { ProgressBar } from "../shared/Display"

export const ListCard = memo(({ list }: { list: ShoppingListSummary }) => {
  const { currency, timeZone } = useAuth()
  const done = list.status === "completed"
  const where = [list.plannedFor && !done && relativeDay(list.plannedFor, timeZone), list.marketName, done && list.completedAt && `Finished ${formatDate(list.completedAt, timeZone)}`].filter(Boolean).join(", ")
  return (
    <li>
      <Link to={`/lists/${list.id}`} className="flex h-full flex-col rounded-2xl border border-line bg-surface p-5 shadow-card transition-colors hover:border-line-strong hover:bg-subtle" data-cy="list-card">
        <span className="font-display text-lg leading-snug font-semibold text-fg">{list.name}</span>
        <span className="mt-0.5 text-sm text-fg-muted">{where || "No date or market yet"}</span>
        <span className="mt-auto block pt-5">
          {list.itemCount > 0 && !done && <ProgressBar value={list.purchasedCount} max={list.itemCount} label={`${list.name}: items bought`} />}
          <span className="mt-2 flex justify-between gap-3 text-sm">
            <span className="text-fg-muted">{list.itemCount === 0 ? "Empty" : done ? `${plural(list.purchasedCount, "item")} bought` : `${list.purchasedCount} of ${list.itemCount} bought`}</span>
            {list.spent > 0 && <span className="font-semibold text-fg">{formatMoney(list.spent, currency)}</span>}
          </span>
        </span>
      </Link>
    </li>
  )
})
ListCard.displayName = "ListCard"
