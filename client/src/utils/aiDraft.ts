import type { MealDraft, ReceiptDraft } from "../types/ai.types"
import { asText, type ItemValue } from "./formSchemas"
import type { ItemPhoto } from "./photo"
import type { Unit } from "./units"

/** What the AI put in each field. A mark shows only while the field still holds that value, so editing or confirming it clears it. */
export type AiMarks = Record<string, { value: string; suggested: boolean }>
interface Row {
  item: ItemValue
  quantity: string
  unit: Unit
}
const nameKey = (name: string) => name.trim().toLowerCase()
export const rowValue = (r: Row) => `${r.quantity} ${r.unit}`
/** Holds the amount too, because a receipt can list one item twice. */
export const rowKey = (r: Row) => `row:${nameKey(r.item.name)}:${rowValue(r)}`

/** Marks what a draft changed, and keeps earlier marks whose value it left alone. */
function mark(marks: AiMarks, key: string, before: string | undefined, after: string, suggested: boolean) {
  if (before !== after || marks[key]?.value === after) marks[key] = { value: after, suggested }
}

/** Joins drafted rows with the typed ones. A row the draft doesn't mention stays, unless the AI wrote it and nobody has touched it. */
function mergeRows<R extends Row>(typed: R[], drafted: { row: R; suggested: boolean }[], marks: AiMarks): R[] {
  const before = new Map(typed.filter((r) => r.item.name.trim()).map((r) => [nameKey(r.item.name), r]))
  const names = new Set(drafted.map((d) => nameKey(d.row.item.name)))
  const kept = typed.filter((r) => r.item.name.trim() && !names.has(nameKey(r.item.name)) && !marks[rowKey(r)])
  for (const { row, suggested } of drafted) {
    const old = before.get(nameKey(row.item.name))
    mark(marks, rowKey(row), old && rowValue(old), rowValue(row), suggested)
  }
  return [...drafted.map((d) => d.row), ...kept]
}

interface MealValues {
  name: string
  description: string
  servings: string
  ingredients: (Row & { note: string })[]
}
/** Fills a field only when the draft has something for it, so an empty answer never wipes what was typed. */
export function mergeMeal<V extends MealValues>(typed: V, draft: MealDraft, earlier: AiMarks): { values: V; marks: AiMarks } {
  const marks = { ...earlier }
  const values = { ...typed }
  const filled = { name: draft.name, description: draft.description, servings: asText(draft.servings) }
  for (const field of ["name", "description", "servings"] as const) {
    if (!filled[field]) continue
    values[field] = filled[field]
    mark(marks, field, typed[field], filled[field], draft.suggestedFields.includes(field))
  }
  const notes = new Map(typed.ingredients.map((r) => [nameKey(r.item.name), r.note]))
  const drafted = draft.ingredients.map((i) => ({
    row: { item: { itemId: i.itemId ?? undefined, name: i.name }, quantity: asText(i.quantity), unit: i.unit, note: i.note || (notes.get(nameKey(i.name)) ?? "") },
    suggested: i.suggested,
  }))
  values.ingredients = mergeRows(typed.ingredients, drafted, marks).slice(0, 60)
  return { values, marks }
}

interface TripValues {
  marketId: string
  shoppedOn: string
  items: (Row & { description: string; totalPrice: string; photo: ItemPhoto | null })[]
}
/** A receipt lists each purchase, so its lines are added after the typed ones and the same item may appear twice. */
export function mergeReceipt<V extends TripValues>(typed: V, draft: ReceiptDraft): { values: V; marks: AiMarks } {
  const marks: AiMarks = {}
  const values = { ...typed }
  for (const [field, value] of [
    ["marketId", draft.marketId],
    ["shoppedOn", draft.shoppedOn],
  ] as const) {
    if (!value) continue
    values[field] = value
    mark(marks, field, typed[field], value, false)
  }
  const read = draft.items.map((i) => ({ item: { itemId: i.itemId ?? undefined, name: i.name }, description: "", quantity: asText(i.quantity), unit: i.unit, totalPrice: asText(i.totalPrice), photo: null }))
  read.forEach((r, i) => mark(marks, rowKey(r), undefined, rowValue(r), draft.items[i].suggested))
  values.items = [...typed.items.filter((r) => r.item.name.trim() || r.totalPrice.trim() || r.photo), ...read].slice(0, 200)
  return { values, marks }
}
