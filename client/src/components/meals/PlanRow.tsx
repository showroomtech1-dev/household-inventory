import { memo } from "react"
import type { NeedState, PlannedIngredient } from "../../types/meal.types"
import type { Tone } from "../../utils/labels"
import { formatQuantity } from "../../utils/units"
import { Badge } from "../shared/Display"
import { Checkbox, Input } from "../shared/Field"
import { UnitSelect } from "../shared/Pickers"
import type { Unit } from "../../utils/units"

export interface PlanChoice {
  buy: boolean
  quantity: string
  unit: Unit
}
const STATES: Record<NeedState, { label: string; tone: Tone }> = {
  covered: { label: "Enough at home", tone: "success" },
  partial: { label: "Some at home", tone: "warning" },
  missing: { label: "None at home", tone: "neutral" },
  check: { label: "Check at home", tone: "info" },
}

interface Props {
  row: PlannedIngredient
  choice: PlanChoice
  error?: string
  onChange: (row: PlannedIngredient, choice: PlanChoice) => void
}
export const PlanRow = memo(({ row, choice, error, onChange }: Props) => {
  const state = STATES[row.state]
  const last = row.lastBought
  const canReuse = last && (last.quantity !== Number(choice.quantity) || last.unit !== choice.unit)
  return (
    <li className="px-4 py-3.5" data-cy="plan-row">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-60">
          <div className="flex items-start gap-2">
            <Checkbox label={row.name} hint={row.meals.join(", ")} checked={choice.buy} onChange={(e) => onChange(row, { ...choice, buy: e.target.checked })} className="flex-1" data-cy="plan-buy" />
            <Badge tone={state.tone}>{state.label}</Badge>
          </div>
          <p className="mt-0.5 ml-9 text-xs text-fg-muted">
            Needs {formatQuantity(row.needed, row.unit)}
            {row.stock && `, ${formatQuantity(row.stock.quantity, row.stock.unit)} at home`}
          </p>
        </div>
        {choice.buy && (
          <div className="ml-9 w-full sm:ml-0 sm:w-56">
            <div className="grid grid-cols-2 gap-2">
              <Input hideLabel label={`How much ${row.name} to buy`} inputMode="decimal" value={choice.quantity} onChange={(e) => onChange(row, { ...choice, quantity: e.target.value })} error={error} data-cy="plan-quantity" />
              <UnitSelect hideLabel label={`Unit for ${row.name}`} value={choice.unit} onChange={(e) => onChange(row, { ...choice, unit: e.target.value as Unit })} data-cy="plan-unit" />
            </div>
            {canReuse && (
              <button type="button" onClick={() => onChange(row, { ...choice, quantity: String(last.quantity), unit: last.unit })} className="mt-1 h-8 text-xs font-semibold text-link hover:underline" data-cy="plan-reuse">
                Use last time's {formatQuantity(last.quantity, last.unit)}
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  )
})
PlanRow.displayName = "PlanRow"
