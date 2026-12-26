import { baseUnit, convert, round3, toBase, type Unit } from "../../../shared/domain/units";
import type { StockStatus } from "../../inventory/dto/inventory.dto";
import type { NeedState, PlannedIngredient } from "../dto/meal.dto";

export interface IngredientNeed {
  itemId: string;
  name: string;
  categoryName: string | null;
  quantity: number;
  unit: Unit;
  meal: string;
  /** Servings wanted ÷ servings the recipe makes. */
  scale: number;
}
type Stock = { quantity: number; unit: Unit; status: StockStatus };

/** Things weighed or measured can be bought in fractions; nobody sells 1.5 bunches. */
const DIVISIBLE = new Set<Unit>(["kg", "g", "litre", "ml", "cup", "derica", "mudu", "paint", "tbsp", "tsp"]);
export const buyable = (quantity: number, unit: Unit) => (DIVISIBLE.has(unit) ? round3(quantity) : Math.ceil(round3(quantity)));

/**
 * Merges the ingredients of several meals into one row per item, then takes off what is already at home.
 * Quantities are added only when their units convert reliably (500 g + 1 kg). Otherwise the item keeps two rows, never a wrong sum.
 */
export function consolidate(needs: IngredientNeed[], stock: Map<string, Stock>, lastBought: Map<string, { quantity: number; unit: Unit }>): PlannedIngredient[] {
  const groups = Map.groupBy(needs, (n) => `${n.itemId}:${baseUnit(n.unit)}`);
  return [...groups.values()].map((group) => {
    const [first] = group;
    const unit = group.every((n) => n.unit === first.unit) ? first.unit : baseUnit(first.unit);
    const total = group.reduce((sum, n) => sum + toBase(n.quantity * n.scale, n.unit), 0) / toBase(1, unit);
    const needed = buyable(total, unit);
    const home = stock.get(first.itemId) ?? null;
    const { state, toBuy } = compare(needed, unit, home);
    return { itemId: first.itemId, name: first.name, categoryName: first.categoryName, unit, needed, toBuy, state, stock: home, lastBought: lastBought.get(first.itemId) ?? null, meals: [...new Set(group.map((n) => n.meal))] };
  });
}

function compare(needed: number, unit: Unit, home: Stock | null): { state: NeedState; toBuy: number } {
  if (!home || home.quantity <= 0) return { state: "missing", toBuy: needed };
  const have = convert(home.quantity, home.unit, unit);
  // "1 bottle" of oil against "2 litres" at home: say so and let the person decide. Suggest buying only when home stock is low.
  if (have === null) return { state: "check", toBuy: home.status === "in_stock" ? 0 : needed };
  if (have >= needed) return { state: "covered", toBuy: 0 };
  return { state: "partial", toBuy: buyable(needed - have, unit) };
}
