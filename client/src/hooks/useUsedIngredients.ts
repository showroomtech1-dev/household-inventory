import { useRef, useState } from "react"
import type { Amount, CookInput, FoodIngredient } from "../types/food.types"
import { amountField, asText } from "../utils/formSchemas"
import type { Unit } from "../utils/units"

export interface UsedRow {
  key: string
  itemId?: string
  name: string
  quantity: string
  unit: Unit
  atHome: Amount | null
  /** Added by the person, so its name can be chosen. */
  added: boolean
}
export type RowErrors = Record<string, { name?: string; quantity?: string }>
type Edit = Partial<Pick<UsedRow, "quantity" | "unit">> & { removed?: boolean }

const fromIngredient = (i: FoodIngredient, added: boolean): UsedRow => ({ key: i.itemId, itemId: i.itemId, name: i.name, quantity: asText(i.quantity), unit: i.unit, atHome: i.atHome, added })
const sameItem = (a: UsedRow, b: UsedRow) => (a.itemId && b.itemId ? a.itemId === b.itemId : a.name.trim().toLowerCase() === b.name.trim().toLowerCase())

/** The ingredients of a pot while they are edited: the ones it starts with, the person's changes to them, and any others they add. */
export function useUsedIngredients(base: FoodIngredient[]) {
  const [edits, setEdits] = useState<Record<string, Edit>>({})
  const [added, setAdded] = useState<UsedRow[]>([])
  const [errors, setErrors] = useState<RowErrors>({})
  const next = useRef(0)
  const rows = [...base.filter((i) => !edits[i.itemId]?.removed).map((i) => ({ ...fromIngredient(i, false), ...edits[i.itemId] })), ...added]

  return {
    rows,
    errors,
    changed: added.length > 0 || Object.keys(edits).length > 0,
    change: (row: UsedRow, patch: Partial<UsedRow>) => {
      if (row.added) setAdded((all) => all.map((r) => (r.key === row.key ? { ...r, ...patch } : r)))
      else setEdits((all) => ({ ...all, [row.key]: { ...all[row.key], ...patch } }))
    },
    remove: (row: UsedRow) => {
      if (row.added) setAdded((all) => all.filter((r) => r.key !== row.key))
      else setEdits((all) => ({ ...all, [row.key]: { removed: true } }))
    },
    add: () => setAdded((all) => [...all, { key: `added-${next.current++}`, name: "", quantity: "", unit: "piece", atHome: null, added: true }]),
    addAll: (items: FoodIngredient[]) => setAdded((all) => [...all, ...items.map((i) => fromIngredient(i, true))]),
    /** The recipe's amounts changed, so typed ones no longer fit. What was taken off or added stays that way. */
    rescale: () => {
      setEdits((all) => Object.fromEntries(Object.entries(all).filter(([, e]) => e.removed)))
      setErrors({})
    },
    startAgain: () => {
      setEdits({})
      setErrors({})
    },
    /** Null when something needs fixing first, which is then shown on its row. */
    read: (): CookInput["uses"] | null => {
      const found: RowErrors = {}
      // A row that was added and never filled in isn't a mistake.
      const filled = rows.filter((r) => !r.added || r.name.trim() || r.quantity.trim())
      const uses = filled.map((r, i) => {
        const amount = amountField.safeParse(r.quantity)
        const name = !r.name.trim() ? "Choose or name an item" : filled.findIndex((x) => sameItem(x, r)) !== i ? "This is already listed" : undefined
        if (name || !amount.success) found[r.key] = { name, quantity: amount.error?.issues[0].message }
        return { ...(r.itemId ? { itemId: r.itemId } : { name: r.name.trim() }), quantity: amount.data ?? 0, unit: r.unit }
      })
      setErrors(found)
      return Object.keys(found).length ? null : uses
    },
  }
}
export type UsedIngredients = ReturnType<typeof useUsedIngredients>
