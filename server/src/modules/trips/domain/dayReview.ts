import { toBase } from "../../../shared/domain/units";
import type { DayItemDTO } from "../dto/trip.dto";

/** How much more (or less) these items cost than they would have at the prices paid before. Items never priced before are left out. */
export function againstLastTime(items: DayItemDTO[]): { items: number; difference: number } {
  const known = items.filter((i) => i.price);
  const difference = known.reduce((sum, { price, quantity, unit }) => sum + (price!.now - price!.previous) * toBase(quantity, unit), 0);
  return { items: known.length, difference: Math.round(difference * 100) / 100 };
}
