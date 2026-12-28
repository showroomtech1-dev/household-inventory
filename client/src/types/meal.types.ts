import type { Unit } from "../utils/units"
import type { Id, ISODateTime, ISODay } from "./api.types"
import type { ItemRef, StockStatus } from "./catalogue.types"

export interface MealListItem {
  id: Id
  name: string
  description: string | null
  servings: number
  isFavourite: boolean
  timesPlanned: number
  lastPlannedAt: ISODateTime | null
  ingredientCount: number
  ingredientNames: string[]
  stepCount: number
}
export interface MealIngredient {
  id: Id
  itemId: Id
  name: string
  categoryName: string | null
  quantity: number
  unit: Unit
  note: string | null
}
export interface MealStep {
  id: Id
  text: string
  minutes: number | null
  photo: { id: Id; thumbnail: string } | null
}
export interface Meal extends Omit<MealListItem, "ingredientCount" | "ingredientNames" | "stepCount"> {
  ingredients: MealIngredient[]
  steps: MealStep[]
}
export interface MealInput {
  name: string
  description?: string | null
  servings: number
  isFavourite: boolean
  ingredients: (ItemRef & { quantity: number; unit: Unit; note?: string | null })[]
  /** A step that is already saved sends its id, which keeps its photo. */
  steps: { id?: Id; text: string; minutes: number | null }[]
}
export interface MealTemplate {
  key: string
  name: string
  servings: number
  added: boolean
  ingredients: { name: string; quantity: number; unit: Unit }[]
}
export interface MealPick {
  mealId: Id
  servings?: number
}
/** covered: enough at home · partial: some · missing: none · check: some, in a unit that can't be compared */
export type NeedState = "covered" | "partial" | "missing" | "check"
export interface PlannedIngredient {
  itemId: Id
  name: string
  categoryName: string | null
  unit: Unit
  needed: number
  toBuy: number
  state: NeedState
  stock: { quantity: number; unit: Unit; status: StockStatus } | null
  lastBought: { quantity: number; unit: Unit } | null
  meals: string[]
}
export interface GenerateListInput {
  meals: MealPick[]
  listId?: Id
  newList?: { name?: string; plannedFor?: ISODay }
  items?: { itemId: Id; quantity: number; unit: Unit }[]
}
export interface GenerateListResult {
  listId: Id | null
  added: number
  merged: number
  skipped: number
  atHome: string[]
}
