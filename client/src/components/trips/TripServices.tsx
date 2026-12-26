import { Pencil, Plus } from "lucide-react"
import { useState } from "react"
import type { Trip, TripServiceCharge } from "../../types/trip.types"
import { formatMoney } from "../../utils/money"
import { Button, IconButton } from "../shared/Button"
import { RowList, Section } from "../shared/Layout"
import { TripServiceDialog } from "./TripServiceDialog"

/** Grinding and other work paid for on the trip. */
export function TripServices({ trip, className }: { trip: Trip; className?: string }) {
  /** Null while adding a new one. Undefined while closed. */
  const [editing, setEditing] = useState<TripServiceCharge | null | undefined>(undefined)
  const names = (s: TripServiceCharge) => trip.items.filter((i) => s.tripItemIds.includes(i.id)).map((i) => i.name)
  const canAdd = trip.items.some((i) => !i.voidedAt)
  if (!canAdd && !trip.services.length) return null
  return (
    <Section
      title="Grinding and services"
      className={className}
      action={
        <Button variant="secondary" size="sm" disabled={!canAdd} onClick={() => setEditing(null)} icon={<Plus className="size-4" aria-hidden />} data-cy="trip-add-service">
          Add grinding
        </Button>
      }
    >
      {trip.services.length ? (
        <RowList aria-label="Grinding and services">
          {trip.services.map((s) => (
            <li key={s.id} className="flex items-start gap-2 py-3 pr-2 pl-4" data-cy="trip-service">
              <div className="min-w-0 flex-1">
                <p className="font-semibold break-words text-fg">{s.name}</p>
                <p className="text-sm break-words text-fg-muted">{names(s).join(", ")}</p>
                {s.description && <p className="mt-0.5 text-sm break-words whitespace-pre-line text-fg">{s.description}</p>}
              </div>
              <p className={s.totalPrice === null ? "pt-0.5 text-sm font-medium text-fg-muted" : "pt-0.5 font-semibold text-fg tabular-nums"}>{s.totalPrice === null ? "No price" : formatMoney(s.totalPrice, trip.currency)}</p>
              <IconButton label={`Edit ${s.name}`} onClick={() => setEditing(s)} className="-mt-1.5" data-cy="trip-service-edit">
                <Pencil className="size-4.5" aria-hidden />
              </IconButton>
            </li>
          ))}
        </RowList>
      ) : (
        <p className="text-sm text-fg-muted">Paid to have something ground, peeled or cut at the market? Add it here so it counts in what you spent.</p>
      )}
      <TripServiceDialog trip={trip} service={editing} open={editing !== undefined} onClose={() => setEditing(undefined)} />
    </Section>
  )
}
