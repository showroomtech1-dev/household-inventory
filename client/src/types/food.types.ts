import type { Unit } from "../utils/units"
import type { Id, ISODateTime, ISODay } from "./api.types"
import type { ItemRef, StockStatus } from "./catalogue.types"

export type FoodView = "left" | "finished"
export interface CookedFood {
  id: Id
  /** Null when it wasn't one of the saved meals. */
  mealId: Id | null
  name: string
  cookedOn: ISODay
  portions: number
  portionsLeft: number
  status: StockStatus
  finishedAt: ISODateTime | null
  note: string | null
  ingredients: FoodIngredient[]
}
export interface Amount {
  quantity: number
  unit: Unit
}
/** An ingredient of a recipe or a pot. `atHome` is null when it isn't in household stock at all, and 0 when it ran out. */
export interface FoodIngredient extends Amount {
  itemId: Id
  name: string
  atHome: Amount | null
}
interface UsedInput {
  uses: (ItemRef & Amount)[]
  /** Move household stock to match, where it is kept in a unit that converts. */
  takeFromStock: boolean
}
export interface CookInput extends UsedInput {
  mealId?: Id
  name?: string
  portions: number
  cookedOn: ISODay
  note: string | null
}
export type EditFoodInput = Pick<CookedFood, "name" | "portions" | "portionsLeft" | "cookedOn" | "note"> & UsedInput
