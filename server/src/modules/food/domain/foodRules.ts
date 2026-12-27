import { convert, round3, type Unit } from "../../../shared/domain/units";
import { stockStatus } from "../../inventory/domain/stockRules";
import type { InventoryRecord, StockStatus } from "../../inventory/dto/inventory.dto";
import type { MealIngredientDTO } from "../../meals/dto/meal.dto";
import type { Amount, IngredientDTO, UsedRecord } from "../dto/food.dto";

/** The last portion of a proper pot counts as almost finished. A pot of one or two starts out that small, so it doesn't. */
const LAST_PORTION_FROM = 3;
export const foodStatus = (portions: number, left: number, flaggedLow: boolean): StockStatus => stockStatus(left, portions >= LAST_PORTION_FROM ? 1 : null, flaggedLow);

/** What the recipe needs for this many portions, beside what is at home. */
export function recipeFor(ingredients: MealIngredientDTO[], scale: number, stock: Map<string, Pick<InventoryRecord, "quantity" | "unit">>): IngredientDTO[] {
  return ingredients.map(({ itemId, name, quantity, unit }) => {
    const home = stock.get(itemId);
    // A pinch scaled down can round to nothing, and an amount has to be above 0.
    return { itemId, name, quantity: round3(quantity * scale) || 0.001, unit, atHome: home ? { quantity: home.quantity, unit: home.unit } : null };
  });
}

/**
 * How much stock should move when an ingredient goes from `before` to `after`, in the stock's own unit: above 0 takes out, below 0 puts back.
 * Only the difference moves, so saving a pot again changes nothing. Units that don't convert are never guessed at.
 */
export function stockMove(before: UsedRecord | undefined, after: Amount | undefined, unit: Unit): number {
  const taken = before?.takenUnit ? convert(before.taken, before.takenUnit, unit) : 0;
  if (taken === null) return 0; // it is kept in another unit now
  const wanted = after ? (convert(after.quantity, after.unit, unit) ?? 0) : 0;
  if (wanted < taken) return round3(wanted - taken);
  const counted = before ? Math.max(convert(before.quantity, before.unit, unit) ?? 0, taken) : 0;
  return Math.max(0, round3(wanted - counted));
}
