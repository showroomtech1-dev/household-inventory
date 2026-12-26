import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../../contexts/AuthContext"
import { useCompleteList } from "../../hooks/useLists"
import type { ShoppingList } from "../../types/list.types"
import { todayIn } from "../../utils/formatDate"
import { plural } from "../../utils/labels"
import { formatMoney } from "../../utils/money"
import { Alert } from "../shared/Alert"
import { Button } from "../shared/Button"
import { Checkbox, Input, Textarea } from "../shared/Field"
import { Modal } from "../shared/Modal"
import { MarketSelect } from "../shared/Pickers"

interface Props {
  open: boolean
  list: ShoppingList
  /** Ticks still waiting for signal. The trip must include them, so it waits too. */
  pending: number
  onClose: () => void
}
export function CompleteListDialog({ open, onClose, ...rest }: Props) {
  return (
    <Modal open={open} onClose={onClose} title="Finish shopping" description="This saves the trip to your history. You'll confirm what reached home next." data-cy="complete-dialog">
      <Fields {...rest} />
    </Modal>
  )
}
function Fields({ list, pending }: Omit<Props, "open" | "onClose">) {
  const { currency, timeZone } = useAuth()
  const navigate = useNavigate()
  const complete = useCompleteList(list.id)
  const today = todayIn(timeZone)
  const [marketId, setMarketId] = useState(list.marketId ?? "")
  const [shoppedOn, setShoppedOn] = useState(today)
  const [notes, setNotes] = useState("")
  const [carryOver, setCarryOver] = useState(true)
  const [touched, setTouched] = useState(false)
  const left = list.itemCount - list.purchasedCount
  const unpriced = list.items.filter((i) => i.purchasedAt && i.totalPrice === null).length

  const submit = () => {
    setTouched(true)
    if (!marketId || !shoppedOn) return
    complete.run({ marketId, shoppedOn, notes: notes.trim() || null, carryOver }, { onSuccess: (r) => void navigate(`/history/${r.tripId}/stock`, { replace: true }) })
  }
  return (
    <div className="space-y-4">
      <p className="rounded-2xl bg-subtle p-4 text-sm text-fg-muted">
        <span className="block font-display text-2xl font-semibold text-fg">{formatMoney(list.spent, currency)}</span>
        {plural(list.purchasedCount, "item")} bought{unpriced > 0 && `, ${unpriced} without a price`}
      </p>
      <MarketSelect value={marketId} onChange={setMarketId} creatable label="Where did you shop?" error={touched && !marketId ? "Choose where you shopped" : undefined} data-cy="complete-market" />
      <Input label="When?" type="date" max={today} value={shoppedOn} onChange={(e) => setShoppedOn(e.target.value)} error={touched && !shoppedOn ? "Choose a date" : undefined} data-cy="complete-date" />
      <Textarea label="Notes (optional)" rows={2} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} data-cy="complete-notes" />
      {left > 0 && <Checkbox label={`Keep the ${plural(left, "item")} you didn't buy`} hint="They move to a new list for next time." checked={carryOver} onChange={(e) => setCarryOver(e.target.checked)} data-cy="complete-carry" />}
      {pending > 0 && <Alert tone="warning">Waiting for signal to save {plural(pending, "item")}. You can finish once they're saved.</Alert>}
      <Button className="w-full" size="lg" loading={complete.loading} disabled={pending > 0} onClick={submit} data-cy="complete-save">
        Save trip
      </Button>
    </div>
  )
}
