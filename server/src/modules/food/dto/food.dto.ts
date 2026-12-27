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
  ingredients: IngredientDTO[];
}
export interface Amount {
  quantity: number;
  unit: Unit;
}
/** An ingredient of a recipe or a pot. `atHome` is null when it isn't in household stock at all, and 0 when it ran out. */
export interface IngredientDTO extends Amount {
  itemId: string;
  name: string;
  atHome: Amount | null;
}
/** As stored: `taken` is what really left household stock for it. */
export interface UsedRecord extends Amount {
  itemId: string;
  taken: number;
  takenUnit: Unit | null;
}
