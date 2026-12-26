import { PackageCheck } from "lucide-react"
import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Button, ButtonLink } from "../../components/shared/Button"
import { Checkbox, Input } from "../../components/shared/Field"
import { Page, PageHeader, RowList, StickyActions } from "../../components/shared/Layout"
import { UnitSelect } from "../../components/shared/Pickers"
import { EmptyState, ErrorState, Spinner } from "../../components/shared/States"
import { useTrip, useTripActions } from "../../hooks/useTrips"
import type { Trip, TripItem } from "../../types/trip.types"
import { amountField } from "../../utils/formSchemas"
import { plural } from "../../utils/labels"
import { compatible, compatibleUnits, formatQuantity, unitLabel, type Unit } from "../../utils/units"

interface Choice {
  home: boolean
  quantity: string
  unit: Unit
}
/** Bought as a bottle but kept in litres: the person has to say how many litres that was. */
const needsUnit = (i: TripItem) => i.stockUnit !== null && !compatible(i.unit, i.stockUnit)
const initial = (i: TripItem): Choice => (needsUnit(i) ? { home: true, quantity: "", unit: i.stockUnit! } : { home: true, quantity: String(i.quantity), unit: i.unit })

function Row({ item, choice, error, onChange }: { item: TripItem; choice: Choice; error?: string; onChange: (c: Choice) => void }) {
  return (
    <li className="px-4 py-3.5" data-cy="bring-home-row">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <Checkbox label={item.name} hint={`Bought ${formatQuantity(item.quantity, item.unit)}`} checked={choice.home} onChange={(e) => onChange({ ...choice, home: e.target.checked })} className="flex-1 basis-48" data-cy="bring-home-tick" />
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
  const { stock } = useTripActions(trip.id)
  const waiting = trip.items.filter((i) => !i.voidedAt && !i.stockedAt)
  const [choices, setChoices] = useState<Record<string, Choice>>(() => Object.fromEntries(waiting.map((i) => [i.id, initial(i)])))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const home = waiting.filter((i) => choices[i.id]?.home)
  const done = () => void navigate(`/history/${trip.id}`, { replace: true })

  if (!waiting.length)
    return <EmptyState icon={<PackageCheck aria-hidden />} title="All in your household stock" message="Everything from this trip has been confirmed." action={<ButtonLink to={`/history/${trip.id}`}>View the trip</ButtonLink>} />
  const save = () => {
    const found: Record<string, string> = {}
    const items = home.map((i) => {
      const parsed = amountField.safeParse(choices[i.id].quantity)
      if (!parsed.success) found[i.id] = parsed.error.issues[0].message
      return { tripItemId: i.id, quantity: parsed.data ?? 0, unit: choices[i.id].unit }
    })
    setErrors(found)
    if (!Object.keys(found).length) stock.run({ items }, { onSuccess: done })
  }
  return (
    <>
      <RowList aria-label="Items bought">
        {waiting.map((i) => (
          <Row key={i.id} item={i} choice={choices[i.id] ?? initial(i)} error={errors[i.id]} onChange={(c) => setChoices((all) => ({ ...all, [i.id]: c }))} />
        ))}
      </RowList>
      <StickyActions>
        <Button variant="secondary" onClick={done} data-cy="bring-home-later">
          Not now
        </Button>
        <Button loading={stock.loading} disabled={!home.length} onClick={save} data-cy="bring-home-save">
          Add {plural(home.length, "item")} to stock
        </Button>
      </StickyActions>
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
      <PageHeader back={{ to: `/history/${id}`, label: "Shopping trip" }} title="What reached home?" description="Your trip is saved. Untick anything that didn't make it home, and change amounts if some was shared or lost." />
      {trip ? <Confirm trip={trip} /> : <ErrorState message={error ?? "This trip doesn't exist."} onRetry={refresh} />}
    </Page>
  )
}
