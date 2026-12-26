import { useAuth } from "../../contexts/AuthContext"
import type { TripCorrection } from "../../types/trip.types"
import { formatDateTime, formatDay } from "../../utils/formatDate"
import { formatMoney } from "../../utils/money"
import { formatAmount } from "../../utils/units"
import { RowList } from "../shared/Layout"

const LABELS: Record<string, string> = {
  itemName: "Item",
  description: "Description",
  quantity: "Amount",
  unit: "Unit",
  totalPrice: "Total paid",
  voided: "On the trip",
  marketName: "Market",
  shoppedOn: "Date",
  notes: "Notes",
  service: "Service",
  servicePrice: "Paid for it",
}

function show(key: string, value: unknown, currency: string): string {
  if (key === "voided") return value ? "No" : "Yes"
  if (value === null || value === undefined || value === "") return "nothing"
  if (key === "totalPrice" || key === "servicePrice") return formatMoney(Number(value), currency)
  if (key === "quantity") return formatAmount(Number(value))
  if (key === "shoppedOn") return formatDay(String(value))
  return String(value)
}
/** What was changed after the trip was saved, and what it said before. */
export function CorrectionList({ corrections, currency }: { corrections: TripCorrection[]; currency: string }) {
  const { timeZone } = useAuth()
  return (
    <RowList aria-label="Corrections">
      {corrections.map((c) => (
        <li key={c.id} className="px-4 py-3 text-sm">
          <p className="font-semibold text-fg">{c.itemName ?? "Trip details"}</p>
          <ul className="mt-0.5 text-fg-muted">
            {Object.keys(c.after)
              .filter((k) => k in LABELS)
              .map((k) => (
                <li key={k}>
                  {LABELS[k]}: <s>{show(k, c.before[k], currency)}</s> is now <strong className="font-semibold text-fg">{show(k, c.after[k], currency)}</strong>
                </li>
              ))}
          </ul>
          <p className="mt-1 text-xs text-fg-subtle">
            {formatDateTime(c.createdAt, timeZone)}
            {c.reason && `. ${c.reason}`}
          </p>
        </li>
      ))}
    </RowList>
  )
}
