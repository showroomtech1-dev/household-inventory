import type { IngredientUse } from "../../types/food.types"
import { asText } from "../../utils/formSchemas"
import { compatibleUnits, formatQuantity, type Unit } from "../../utils/units"
import { Checkbox, Input } from "../shared/Field"
import { UnitSelect } from "../shared/Pickers"

export interface UseChoice {
  take: boolean
  quantity: string
  unit: Unit
}
/** Ticked only when the amount is known, so nothing is taken out on a guess. */
export const suggestedUse = (row: IngredientUse): UseChoice => ({ take: row.suggested !== null, quantity: asText(row.suggested), unit: row.atHome?.unit ?? row.needed.unit })

/** One ingredient, and how much of it to take out of household stock. */
export function UseRow({ row, choice, error, onChange }: { row: IngredientUse; choice: UseChoice; error?: string; onChange: (choice: UseChoice) => void }) {
  const recipe = `The recipe uses ${formatQuantity(row.needed.quantity, row.needed.unit)}`
  if (!row.atHome)
    return (
      <li className="px-4 py-3.5 pl-13" data-cy="use-row">
        <p className="text-sm font-medium text-fg">{row.name}</p>
        <p className="mt-0.5 text-xs text-fg-muted">{recipe}. None in your household stock, so there's nothing to take out.</p>
      </li>
    )
  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-3 px-4 py-3.5" data-cy="use-row">
      <div className="min-w-0 flex-1 basis-60">
        <Checkbox
          label={row.name}
          hint={`${recipe}. ${formatQuantity(row.atHome.quantity, row.atHome.unit)} at home.${row.suggested === null ? " These can't be compared, so tick it and say how much you used." : ""}`}
          checked={choice.take}
          onChange={(e) => onChange({ ...choice, take: e.target.checked })}
          data-cy="use-take"
        />
      </div>
      {choice.take && (
        <div className="ml-9 grid w-full grid-cols-2 gap-2 sm:ml-0 sm:w-56">
          <Input hideLabel label={`How much ${row.name} you used`} inputMode="decimal" autoComplete="off" value={choice.quantity} onChange={(e) => onChange({ ...choice, quantity: e.target.value })} error={error} data-cy="use-quantity" />
          <UnitSelect hideLabel label={`Unit for ${row.name}`} units={compatibleUnits(row.atHome.unit)} value={choice.unit} onChange={(e) => onChange({ ...choice, unit: e.target.value as Unit })} data-cy="use-unit" />
        </div>
      )}
    </li>
  )
}
