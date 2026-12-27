import { Plus, Trash2 } from "lucide-react"
import type { ReactNode } from "react"
import type { UsedIngredients, UsedRow } from "../../hooks/useUsedIngredients"
import { compatible, formatQuantity, unitLabel, type Unit } from "../../utils/units"
import { Button, IconButton } from "../shared/Button"
import { Checkbox, Input } from "../shared/Field"
import { ItemPicker } from "../shared/ItemPicker"
import { RowList } from "../shared/Layout"
import { UnitSelect } from "../shared/Pickers"

/** Says what will happen to household stock, so nothing about it is a surprise. */
function stockHint({ atHome, unit }: UsedRow, taking: boolean): string {
  if (!atHome) return taking ? "Not in your stock, so nothing changes there." : "Not in your stock."
  if (!atHome.quantity) return "None left at home."
  const home = `${formatQuantity(atHome.quantity, atHome.unit)} at home.`
  return taking && !compatible(unit, atHome.unit) ? `${home} To take it from stock, enter how much in ${unitLabel(2, atHome.unit)}.` : home
}

interface Props {
  used: UsedIngredients
  /** Null for someone who can't change household stock. */
  stock: { checked: boolean; onChange: (v: boolean) => void; hint: string } | null
  /** Shown while there is nothing in the list. */
  empty: ReactNode
}
/** What went into the pot. Every row can be changed or taken off, and others added. */
export function IngredientsUsed({ used, stock, empty }: Props) {
  const { rows, errors, change, remove, add } = used
  return (
    <div className="space-y-4">
      {rows.length > 0 ? (
        // Item matches drop down past the edge of the list.
        <RowList aria-label="Ingredients used" className="overflow-visible">
          {rows.map((r) => (
            <li key={r.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 gap-y-2.5 py-3.5 pr-2 pl-4 sm:grid-cols-[minmax(0,1fr)_14rem_auto] sm:gap-x-4" data-cy="used-row">
              <div className="min-w-0">
                {r.added ? (
                  <ItemPicker
                    hideLabel
                    label="Ingredient"
                    placeholder="e.g. Stockfish"
                    value={{ itemId: r.itemId, name: r.name }}
                    error={errors[r.key]?.name}
                    onChange={(value, known) => {
                      const home = known?.stock ? { quantity: known.stock.quantity, unit: known.stock.unit } : null
                      change(r, { itemId: value.itemId, name: value.name, atHome: home, ...(known ? { unit: home?.unit ?? known.defaultUnit } : {}) })
                    }}
                    data-cy="used-name"
                  />
                ) : (
                  <p className="text-sm font-semibold break-words text-fg">{r.name}</p>
                )}
                {(r.itemId || !r.added) && <p className="mt-0.5 text-xs text-fg-muted">{stockHint(r, stock?.checked ?? false)}</p>}
              </div>
              <IconButton label={`Remove ${r.name || "this ingredient"}`} onClick={() => remove(r)} className="sm:order-last" data-cy="used-remove">
                <Trash2 className="size-4.5" aria-hidden />
              </IconButton>
              <div className="col-span-2 grid grid-cols-2 items-start gap-2 pr-2 sm:col-span-1 sm:pr-0">
                <Input
                  hideLabel
                  label={`How much ${r.name || "of it"} you used`}
                  placeholder="How much"
                  inputMode="decimal"
                  autoComplete="off"
                  value={r.quantity}
                  onChange={(e) => change(r, { quantity: e.target.value })}
                  error={errors[r.key]?.quantity}
                  data-cy="used-quantity"
                />
                <UnitSelect hideLabel label={`Unit for ${r.name || "this ingredient"}`} value={r.unit} onChange={(e) => change(r, { unit: e.target.value as Unit })} data-cy="used-unit" />
              </div>
            </li>
          ))}
        </RowList>
      ) : (
        empty
      )}
      <Button variant="secondary" size="sm" disabled={rows.length >= 60} onClick={add} icon={<Plus className="size-4" aria-hidden />} data-cy="used-add">
        Add another ingredient
      </Button>
      {stock && rows.length > 0 && <Checkbox label="Update household stock" hint={stock.hint} checked={stock.checked} onChange={(e) => stock.onChange(e.target.checked)} data-cy="used-stock" />}
    </div>
  )
}
