import { PackageCheck, Pencil, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Button, ButtonLink, IconButton } from "../../components/shared/Button"
import { Checkbox, Input } from "../../components/shared/Field"
import { Page, PageHeader, RowList, StickyActions } from "../../components/shared/Layout"
import { ConfirmDialog } from "../../components/shared/Modal"
import { UnitSelect } from "../../components/shared/Pickers"
import { EmptyState, ErrorState, Spinner } from "../../components/shared/States"
import { AddTripItemDialog } from "../../components/trips/AddTripItemDialog"
import { CorrectItemDialog } from "../../components/trips/CorrectItemDialog"
import { ItemPhotoButton } from "../../components/trips/ItemPhotoButton"
import { TripServiceDialog } from "../../components/trips/TripServiceDialog"
import { useTrip, useTripActions } from "../../hooks/useTrips"
import type { Trip, TripItem } from "../../types/trip.types"
import { amountField } from "../../utils/formSchemas"
import { plural } from "../../utils/labels"
import { workDoneOn } from "../../utils/trips"
import { compatible, compatibleUnits, formatQuantity, unitLabel, type Unit } from "../../utils/units"

interface Choice {
  home: boolean
  quantity: string
  unit: Unit
}
/** Bought as a bottle but kept in litres: the person has to say how many litres that was. */
const needsUnit = (i: TripItem) => i.stockUnit !== null && !compatible(i.unit, i.stockUnit)
const initial = (i: TripItem): Choice => (needsUnit(i) ? { home: true, quantity: "", unit: i.stockUnit! } : { home: true, quantity: String(i.quantity), unit: i.unit })

interface RowProps {
  tripId: string
  item: TripItem
  /** What was done to it at the market, such as "Grinding". */
  work: string
  choice: Choice
  error?: string
  onChange: (c: Choice) => void
  onEdit: () => void
  onRemove: () => void
}
function Row({ tripId, item, work, choice, error, onChange, onEdit, onRemove }: RowProps) {
  return (
    <li className="px-4 py-3.5" data-cy="bring-home-row">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <Checkbox
          label={item.name}
          hint={
            <>
              Bought {formatQuantity(item.quantity, item.unit)}
              {item.description && <span className="block break-words">{item.description}</span>}
              {work && <span className="block break-words">{work}</span>}
            </>
          }
          checked={choice.home}
          onChange={(e) => onChange({ ...choice, home: e.target.checked })}
          className="flex-1 basis-32"
          data-cy="bring-home-tick"
        />
        <div className="-mt-1.5 -mr-2 flex sm:order-last sm:mt-0.5">
          <ItemPhotoButton tripId={tripId} item={item} className="mr-1" />
          <IconButton label={`Edit ${item.name}`} onClick={onEdit} data-cy="bring-home-edit">
            <Pencil className="size-4.5" aria-hidden />
          </IconButton>
          <IconButton label={`Remove ${item.name}`} onClick={onRemove} data-cy="bring-home-remove">
            <Trash2 className="size-4.5" aria-hidden />
          </IconButton>
        </div>
        {choice.home && (
          <div className="ml-9 w-full sm:ml-0 sm:w-60">
            <div className="grid grid-cols-2 gap-2">
              <Input hideLabel label={`How much ${item.name} came home`} inputMode="decimal" value={choice.quantity} onChange={(e) => onChange({ ...choice, quantity: e.target.value })} error={error} data-cy="bring-home-quantity" />
              <UnitSelect
                hideLabel
                label={`Unit for ${item.name}`}
                units={item.stockUnit ? compatibleUnits(item.stockUnit) : undefined}
                value={choice.unit}
                onChange={(e) => onChange({ ...choice, unit: e.target.value as Unit })}
                data-cy="bring-home-unit"
              />
            </div>
            {needsUnit(item) && (
              <p className="mt-1.5 text-xs text-fg-muted">
                You keep this in {unitLabel(2, item.stockUnit!)}. How much was {formatQuantity(item.quantity, item.unit)}?
              </p>
            )}
          </div>
        )}
      </div>
    </li>
  )
}

function Confirm({ trip }: { trip: Trip }) {
  const navigate = useNavigate()
  const { stock, removeItem } = useTripActions(trip.id)
  const waiting = trip.items.filter((i) => !i.voidedAt && !i.stockedAt)
  /** Only what was changed here. Everything else follows the trip, including items added or edited just now. */
  const [changed, setChanged] = useState<Record<string, Choice>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [adding, setAdding] = useState(false)
  const [addingWork, setAddingWork] = useState(false)
  const [editing, setEditing] = useState<TripItem | null>(null)
  const [removing, setRemoving] = useState<TripItem | null>(null)
  const choiceFor = (i: TripItem) => changed[i.id] ?? initial(i)
  const home = waiting.filter((i) => choiceFor(i).home)
  const done = () => void navigate(`/history/${trip.id}`, { replace: true })
  /** A corrected item starts again from its new amount. */
  const forget = (id: string) => {
    const without = <T,>(all: Record<string, T>) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id))
    setChanged(without)
    setErrors(without)
  }

  const save = () => {
    const found: Record<string, string> = {}
    const items = home.map((i) => {
      const { quantity, unit } = choiceFor(i)
      const parsed = amountField.safeParse(quantity)
      if (!parsed.success) found[i.id] = parsed.error.issues[0].message
      return { tripItemId: i.id, quantity: parsed.data ?? 0, unit }
    })
    setErrors(found)
    if (!Object.keys(found).length) stock.run({ items }, { onSuccess: () => void navigate(`/history/day/${trip.shoppedOn}`, { replace: true }) })
  }
  const addButton = (
    <Button variant="secondary" className="w-full sm:w-auto" onClick={() => setAdding(true)} icon={<Plus className="size-4.5" aria-hidden />} data-cy="bring-home-add">
      Add another item
    </Button>
  )
  return (
    <>
      {waiting.length ? (
        <>
          <RowList aria-label="Items bought">
            {waiting.map((i) => (
              <Row
                key={i.id}
                tripId={trip.id}
                item={i}
                work={workDoneOn(trip, i.id)}
                choice={choiceFor(i)}
                error={errors[i.id]}
                onChange={(c) => setChanged((all) => ({ ...all, [i.id]: c }))}
                onEdit={() => setEditing(i)}
                onRemove={() => setRemoving(i)}
              />
            ))}
          </RowList>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {addButton}
            <Button variant="secondary" className="w-full sm:w-auto" onClick={() => setAddingWork(true)} icon={<Plus className="size-4.5" aria-hidden />} data-cy="bring-home-service">
              Add grinding
            </Button>
          </div>
          <StickyActions>
            <Button variant="secondary" onClick={done} data-cy="bring-home-later">
              Not now
            </Button>
            <Button loading={stock.loading} disabled={!home.length} onClick={save} data-cy="bring-home-save">
              Add {plural(home.length, "item")} to stock
            </Button>
          </StickyActions>
        </>
      ) : (
        <EmptyState
          icon={<PackageCheck aria-hidden />}
          title={trip.itemCount ? "All in your household stock" : "Nothing left on this trip"}
          message={trip.itemCount ? "Everything from this trip has been confirmed." : "Every item was taken off. Add what you bought, or go back to the trip."}
          action={
            <div className="flex flex-wrap justify-center gap-2.5">
              {addButton}
              <ButtonLink to={`/history/${trip.id}`}>View the trip</ButtonLink>
            </div>
          }
        />
      )}
      <TripServiceDialog trip={trip} open={addingWork} onClose={() => setAddingWork(false)} />
      <AddTripItemDialog tripId={trip.id} currency={trip.currency} open={adding} onClose={() => setAdding(false)} />
      <CorrectItemDialog tripId={trip.id} currency={trip.currency} item={editing} onClose={() => setEditing(null)} onSaved={forget} />
      <ConfirmDialog
        open={removing !== null}
        title={`Remove ${removing?.name ?? "item"}?`}
        message="Use this if you didn't buy it. It stops counting in what you spent, and stays crossed out on the trip. If you bought it but it didn't get home, untick it instead."
        confirmLabel="Remove"
        destructive
        loading={removeItem.loading}
        onConfirm={() => removing && removeItem.run(removing.id, { onSuccess: () => setRemoving(null) })}
        onCancel={() => setRemoving(null)}
      />
    </>
  )
}

/** Buying isn't the same as having: stock goes up only for what is confirmed here. */
export default function BringHomePage() {
  const { id = "" } = useParams()
  const { data: trip, loading, error, refresh } = useTrip(id)
  if (loading) return <Spinner />
  return (
    <Page narrow>
      <PageHeader
        back={{ to: `/history/${id}`, label: "Shopping trip" }}
        title="What reached home?"
        description="Your trip is saved. Untick anything that didn't make it home, and change amounts if some was shared or lost. You can also edit, remove or add items."
      />
      {trip ? <Confirm trip={trip} /> : <ErrorState message={error ?? "This trip doesn't exist."} onRetry={refresh} />}
    </Page>
  )
}
