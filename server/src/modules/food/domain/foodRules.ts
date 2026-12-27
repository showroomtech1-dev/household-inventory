import { convert, round3 } from "../../../shared/domain/units";
import { stockStatus } from "../../inventory/domain/stockRules";
import type { InventoryRecord, StockStatus } from "../../inventory/dto/inventory.dto";
import type { MealIngredientDTO } from "../../meals/dto/meal.dto";
import type { IngredientUse } from "../dto/food.dto";

/** The last portion of a proper pot counts as almost finished. A pot of one or two starts out that small, so it doesn't. */
const LAST_PORTION_FROM = 3;
export const foodStatus = (portions: number, left: number, flaggedLow: boolean): StockStatus => stockStatus(left, portions >= LAST_PORTION_FROM ? 1 : null, flaggedLow);

/** What cooking this much would use. Never more than is there, and never a guess between units that don't convert. */
export function ingredientUses(ingredients: MealIngredientDTO[], scale: number, stock: Map<string, Pick<InventoryRecord, "quantity" | "unit">>): IngredientUse[] {
  return ingredients.map(({ itemId, name, quantity, unit }) => {
    const needed = round3(quantity * scale);
    const home = stock.get(itemId);
    const atHome = home && home.quantity > 0 ? { quantity: home.quantity, unit: home.unit } : null;
    const inStockUnit = atHome && convert(needed, unit, atHome.unit);
    return { itemId, name, needed: { quantity: needed, unit }, atHome, suggested: atHome && inStockUnit ? Math.min(inStockUnit, atHome.quantity) : null };
  });
}
