import { PackageOpen, Pencil, Plus, RotateCcw } from "lucide-react"
import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { Alert } from "../../components/shared/Alert"
import { Button, ButtonLink } from "../../components/shared/Button"
import { Card, Details } from "../../components/shared/Display"
import { Page, PageHeader, RowList, Section } from "../../components/shared/Layout"
import { ErrorState, Spinner } from "../../components/shared/States"
import { AddTripItemDialog } from "../../components/trips/AddTripItemDialog"
import { CorrectionList } from "../../components/trips/CorrectionList"
import { CorrectItemDialog } from "../../components/trips/CorrectItemDialog"
import { CorrectTripDialog } from "../../components/trips/CorrectTripDialog"
import { TripItemRow } from "../../components/trips/TripItemRow"
import { useAddToList } from "../../hooks/useLists"
import { useTrip } from "../../hooks/useTrips"
import type { TripItem } from "../../types/trip.types"
import { formatDay } from "../../utils/formatDate"
import { plural } from "../../utils/labels"
import { formatMoney } from "../../utils/money"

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
    <Page narrow>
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
      <Card>
        <p className="text-sm text-fg-muted">Spent</p>
        <p className="mb-5 font-display text-4xl font-semibold">{formatMoney(trip.total, trip.currency)}</p>
        <Details
          items={[
            { label: "Items", value: `${trip.itemCount}${trip.unpricedCount ? `, ${trip.unpricedCount} without a price` : ""}` },
            {
              label: "Shopping list",
              value: trip.listId ? (
                <Link to={`/lists/${trip.listId}`} className="text-link hover:underline">
                  {trip.listName}
                </Link>
              ) : (
                "Recorded without a list"
              ),
            },
            ...(trip.notes ? [{ label: "Notes", value: trip.notes }] : []),
          ]}
        />
      </Card>
      <Section
        title="What you bought"
        className="mt-8"
        action={
          <Button variant="secondary" size="sm" onClick={() => setAdding(true)} icon={<Plus className="size-4" aria-hidden />} data-cy="trip-add-item">
            Add item
          </Button>
        }
      >
        <RowList aria-label="Items bought">
          {trip.items.map((i) => (
            <TripItemRow key={i.id} item={i} currency={trip.currency} onCorrect={setCorrecting} />
          ))}
        </RowList>
      </Section>
      {trip.corrections.length > 0 && (
        <Section title="Corrections" className="mt-8">
          <CorrectionList corrections={trip.corrections} currency={trip.currency} />
        </Section>
      )}
      <AddTripItemDialog tripId={id} currency={trip.currency} open={adding} onClose={() => setAdding(false)} />
      <CorrectItemDialog tripId={id} currency={trip.currency} item={correcting} onClose={() => setCorrecting(null)} />
      <CorrectTripDialog trip={trip} open={editing} onClose={() => setEditing(false)} />
    </Page>
  )
}
