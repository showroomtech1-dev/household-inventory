import { useState } from "react"
import { useAuth } from "../../contexts/AuthContext"
import { useTripActions } from "../../hooks/useTrips"
import type { Trip } from "../../types/trip.types"
import { todayIn } from "../../utils/formatDate"
import { Button } from "../shared/Button"
import { Input, Textarea } from "../shared/Field"
import { Modal } from "../shared/Modal"
import { MarketSelect } from "../shared/Pickers"

/** Mirrors the backend updateTripSchema. */
export function CorrectTripDialog({ trip, open, onClose }: { trip: Trip; open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Correct this trip" description="The date, market or notes. What it said before is kept." data-cy="correct-trip-dialog">
      <Fields trip={trip} onClose={onClose} />
    </Modal>
  )
}
function Fields({ trip, onClose }: { trip: Trip; onClose: () => void }) {
  const { timeZone } = useAuth()
  const { update } = useTripActions(trip.id)
  const [marketId, setMarketId] = useState(trip.marketId)
  const [shoppedOn, setShoppedOn] = useState(trip.shoppedOn)
  const [notes, setNotes] = useState(trip.notes ?? "")
  const [reason, setReason] = useState("")
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (marketId && shoppedOn) update.run({ marketId, shoppedOn, notes: notes.trim() || null, reason: reason.trim() || null }, { onSuccess: onClose })
      }}
      className="space-y-4"
    >
      <MarketSelect value={marketId} onChange={setMarketId} creatable error={marketId ? undefined : "Choose a market"} data-cy="correct-market" />
      <Input label="Date" type="date" max={todayIn(timeZone)} value={shoppedOn} onChange={(e) => setShoppedOn(e.target.value)} error={shoppedOn ? undefined : "Choose a date"} data-cy="correct-date" />
      <Textarea label="Notes" rows={2} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} data-cy="correct-notes" />
      <Input label="Why? (optional)" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} data-cy="correct-trip-reason" />
      <Button type="submit" className="w-full" loading={update.loading} data-cy="correct-trip-save">
        Save correction
      </Button>
    </form>
  )
}
