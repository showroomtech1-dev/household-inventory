import { ChevronRight, PackageOpen } from "lucide-react"
import { memo } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "../../contexts/AuthContext"
import type { TripListItem } from "../../types/trip.types"
import { relativeDay } from "../../utils/formatDate"
import { plural } from "../../utils/labels"
import { formatMoney } from "../../utils/money"
import { Badge } from "../shared/Display"

export const TripRow = memo(({ trip }: { trip: TripListItem }) => {
  const { currency, timeZone } = useAuth()
  const more = trip.itemCount - trip.itemNames.length
  return (
    <li>
      <Link to={`/history/${trip.id}`} className="flex items-center gap-3 py-3.5 pr-3 pl-4 hover:bg-subtle" data-cy="trip-row">
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="truncate font-semibold text-fg">{trip.marketName}</span>
            <span className="shrink-0 font-semibold text-fg tabular-nums">{formatMoney(trip.total, currency)}</span>
          </span>
          <span className="mt-0.5 block text-xs text-fg-muted">
            {relativeDay(trip.shoppedOn, timeZone)}, {plural(trip.itemCount, "item")}
            {trip.unpricedCount > 0 && `, ${trip.unpricedCount} without a price`}
          </span>
          <span className="mt-0.5 block truncate text-xs text-fg-subtle">
            {trip.itemNames.join(", ")}
            {more > 0 && ` and ${more} more`}
          </span>
          {trip.awaitingStock > 0 && (
            <Badge tone="info" className="mt-2" icon={<PackageOpen className="size-3.5" aria-hidden />}>
              {plural(trip.awaitingStock, "item")} not yet in household stock
            </Badge>
          )}
        </span>
        <ChevronRight className="size-4.5 shrink-0 text-fg-subtle" aria-hidden />
      </Link>
    </li>
  )
})
TripRow.displayName = "TripRow"
