import type { Unit } from "../../../shared/domain/units";
import type { StockStatus } from "../../inventory/dto/inventory.dto";

export interface FoodRecord {
  id: string;
  householdId: string;
  mealId: string | null;
  name: string;
  cookedOn: string;
  portions: number;
  portionsLeft: number;
  status: StockStatus;
  flaggedLow: boolean;
  statusSince: Date;
  note: string | null;
}
export interface FoodDTO {
  id: string;
  mealId: string | null;
  name: string;
  cookedOn: string;
  portions: number;
  portionsLeft: number;
  status: StockStatus;
  finishedAt: Date | null;
  note: string | null;
}
/** An ingredient set against what is at home, before anything is taken out. */
export interface IngredientUse {
  itemId: string;
  name: string;
  needed: { quantity: number; unit: Unit };
  /** Null when none is in stock. */
  atHome: { quantity: number; unit: Unit } | null;
  /** How much to take out, in the stock's own unit. Null when the two units can't be compared, so the person has to say. */
  suggested: number | null;
}
