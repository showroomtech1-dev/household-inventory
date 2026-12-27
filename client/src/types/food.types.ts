import type { Unit } from "../utils/units"
import type { Id, ISODateTime, ISODay } from "./api.types"
import type { StockStatus } from "./catalogue.types"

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
}
interface Amount {
  quantity: number
  unit: Unit
}
/** An ingredient set against what is at home, before anything is taken out. */
export interface IngredientUse {
  itemId: Id
  name: string
  needed: Amount
  atHome: Amount | null
  /** In the stock's own unit. Null when the two units can't be compared. */
  suggested: number | null
}
export interface CookInput {
  mealId?: Id
  name?: string
  portions: number
  cookedOn: ISODay
  note: string | null
  uses: ({ itemId: Id } & Amount)[]
}
export type CorrectFoodInput = Pick<CookedFood, "portions" | "portionsLeft" | "cookedOn" | "note">
