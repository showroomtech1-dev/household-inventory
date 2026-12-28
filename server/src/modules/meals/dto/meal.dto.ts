import type { Unit } from "../../../shared/domain/units";
import type { StockStatus } from "../../inventory/dto/inventory.dto";

export interface MealListDTO {
  id: string;
  name: string;
  description: string | null;
  servings: number;
  isFavourite: boolean;
  timesPlanned: number;
  lastPlannedAt: Date | null;
  ingredientCount: number;
  ingredientNames: string[];
  stepCount: number;
}
export interface MealIngredientDTO {
  id: string;
  itemId: string;
  name: string;
  categoryName: string | null;
  quantity: number;
  unit: Unit;
  note: string | null;
}
export interface MealStepDTO {
  id: string;
  text: string;
  minutes: number | null;
  /** The full picture is fetched when it is opened. */
  photo: { id: string; thumbnail: string } | null;
}
/** What shopping and cooking need. */
export interface MealRecipeDTO extends Omit<MealListDTO, "ingredientCount" | "ingredientNames" | "stepCount"> {
  ingredients: MealIngredientDTO[];
}
export interface MealDTO extends MealRecipeDTO {
  steps: MealStepDTO[];
}

/** covered: enough at home · partial: some at home · missing: none · check: some at home, but in a unit we can't compare */
export type NeedState = "covered" | "partial" | "missing" | "check";
export interface PlannedIngredient {
  itemId: string;
  name: string;
  categoryName: string | null;
  unit: Unit;
  needed: number;
  toBuy: number;
  state: NeedState;
  stock: { quantity: number; unit: Unit; status: StockStatus } | null;
  /** How much was bought last time, so it can be reused. */
  lastBought: { quantity: number; unit: Unit } | null;
  meals: string[];
}
export interface TemplateDTO {
  key: string;
  name: string;
  servings: number;
  added: boolean;
  ingredients: { name: string; quantity: number; unit: Unit }[];
}
