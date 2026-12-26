import { PackageOpen, Pencil, Plus, RotateCcw, ThumbsUp } from "lucide-react"
import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { Alert } from "../../components/shared/Alert"
import { Button, ButtonLink } from "../../components/shared/Button"
import { Card } from "../../components/shared/Display"
import { Page, PageHeader, RowList, Section } from "../../components/shared/Layout"
import { ErrorState, Spinner } from "../../components/shared/States"
import { AddTripItemDialog } from "../../components/trips/AddTripItemDialog"
import { CorrectionList } from "../../components/trips/CorrectionList"
import { CorrectItemDialog } from "../../components/trips/CorrectItemDialog"
import { CorrectTripDialog } from "../../components/trips/CorrectTripDialog"
import { TripItemRow } from "../../components/trips/TripItemRow"
import { TripServices } from "../../components/trips/TripServices"
import { useAddToList } from "../../hooks/useLists"
import { useTrip } from "../../hooks/useTrips"
import type { TripItem } from "../../types/trip.types"
import { formatDay } from "../../utils/formatDate"
import { plural } from "../../utils/labels"
import { formatMoney } from "../../utils/money"
import { workDoneOn } from "../../utils/trips"

export default function TripPage() {
  const { id = "" } = useParams()
  const { data: trip, loading, error, refresh } = useTrip(id)
  const add = useAddToList()
  const [correcting, setCorrecting] = useState<TripItem | null>(null)
  const [editing, setEditing] = useState(false)
  const [adding, setAdding] = useState(false)
  if (loading) return <Spinner />
  if (!trip)
    return (
      <Page narrow>
        <ErrorState message={error ?? "This trip doesn't exist."} onRetry={refresh} />
      </Page>
    )
  const kept = trip.items.filter((i) => !i.voidedAt)
  const buyAgain = () => add.run(kept.map((i) => ({ itemId: i.itemId, quantity: i.quantity, unit: i.unit, source: "history" as const })))
  return (
    <Page>
      <PageHeader
        back={{ to: "/history", label: "Shopping history" }}
        title={trip.marketName}
        description={formatDay(trip.shoppedOn, "EEEE d MMMM yyyy")}
        actions={
          <>
            <Button variant="secondary" onClick={() => setEditing(true)} icon={<Pencil className="size-4" aria-hidden />} data-cy="correct-trip">
              Correct
            </Button>
            <Button loading={add.loading} disabled={!kept.length} onClick={buyAgain} icon={<RotateCcw className="size-4" aria-hidden />} data-cy="buy-again">
              Buy these again
            </Button>
          </>
        }
      />
      {trip.awaitingStock > 0 && (
        <Alert
          tone="accent"
          className="mb-5"
          action={
            <ButtonLink to={`/history/${id}/stock`} size="sm" icon={<PackageOpen className="size-4" aria-hidden />} data-cy="bring-home">
              Confirm
            </ButtonLink>
          }
        >
          {plural(trip.awaitingStock, "item")} from this trip {trip.awaitingStock === 1 ? "isn't" : "aren't"} in your household stock yet.
        </Alert>
      )}
      {/* Wide screens put the items on the left and everything about the trip beside them, so a long trip still fits. */}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem] xl:grid-rows-[auto_1fr]">
        <Card className="xl:col-start-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <p className="font-display text-3xl font-semibold">
              {formatMoney(trip.total, trip.currency)} <span className="font-sans text-sm font-normal text-fg-muted">spent</span>
            </p>
            <p className="text-sm text-fg-muted">
              {plural(trip.itemCount, "item")}
              {trip.unpricedCount > 0 && `, ${trip.unpricedCount} without a price`}
            </p>
          </div>
          {trip.listId && (
            <p className="mt-2 text-sm text-fg-muted">
              From{" "}
              <Link to={`/lists/${trip.listId}`} className="font-semibold text-link hover:underline">
                {trip.listName}
              </Link>
            </p>
          )}
          {trip.notes && <p className="mt-2 text-sm break-words whitespace-pre-line text-fg">{trip.notes}</p>}
          {kept.length > 0 && (
            <ButtonLink to={`/history/day/${trip.shoppedOn}`} variant="secondary" className="mt-4 w-full" icon={<ThumbsUp className="size-4" aria-hidden />} data-cy="review-day">
              {trip.reviewedCount ? "See the day's review" : "Review what you bought"}
            </ButtonLink>
          )}
        </Card>
        <Section
          title="What you bought"
          className="xl:col-start-1 xl:row-span-2 xl:row-start-1"
          action={
            <Button variant="secondary" size="sm" onClick={() => setAdding(true)} icon={<Plus className="size-4" aria-hidden />} data-cy="trip-add-item">
              Add item
            </Button>
          }
        >
          <RowList aria-label="Items bought" className="md:grid md:grid-cols-2 md:gap-px md:divide-y-0 md:bg-line md:*:last:odd:col-span-full">
            {trip.items.map((i) => (
              <TripItemRow key={i.id} tripId={id} item={i} work={workDoneOn(trip, i.id)} currency={trip.currency} onCorrect={setCorrecting} />
            ))}
          </RowList>
        </Section>
        <div className="min-w-0 space-y-6 xl:col-start-2">
          <TripServices trip={trip} />
          {trip.corrections.length > 0 && (
            <details data-cy="trip-corrections">
              <summary className="cursor-pointer rounded-lg py-1.5 font-display text-lg font-semibold text-fg">
                Corrections <span className="font-sans text-sm font-normal text-fg-muted">({trip.corrections.length})</span>
              </summary>
              <div className="mt-2">
                <CorrectionList corrections={trip.corrections} currency={trip.currency} />
              </div>
            </details>
          )}
        </div>
      </div>
      <AddTripItemDialog tripId={id} currency={trip.currency} open={adding} onClose={() => setAdding(false)} />
      <CorrectItemDialog tripId={id} currency={trip.currency} item={correcting} onClose={() => setCorrecting(null)} />
      <CorrectTripDialog trip={trip} open={editing} onClose={() => setEditing(false)} />
    </Page>
  )
}
