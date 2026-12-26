import { z } from "zod";
import { type Unit, UNITS } from "../../../shared/domain/units";
import type { UnitHintDTO } from "../dto/ai.dto";
import { itemQuantity, itemUnit, list, number, object, text, usableQuantity } from "./draftItems";
import { fit, looseList, looseText } from "./lenient";
import { DATA_RULE, joinSections, section } from "./prompt";

const MAX_OPTIONS = 4;

export const unitHintReply = z.object({ options: looseList(z.object({ quantity: itemQuantity, unit: itemUnit, meaning: looseText })) });
export type UnitHintReply = z.infer<typeof unitHintReply>;

export const UNIT_HINT_JSON_SCHEMA = object({
  options: list(
    object({
      quantity: number("How many of the unit someone usually buys at once. 1 for a portion."),
      unit: { type: "string", enum: [...UNITS], description: "The unit it is sold in." },
      meaning: text('A few plain words in the present tense saying when to pick this one, like "The seller cuts it for the money you give".'),
    }),
    `The ways this item is usually bought, the most common first. At most ${MAX_OPTIONS}, each with a different unit.`,
  ),
});

export const UNIT_HINT_SYSTEM = `Someone is writing down something they bought at a market or shop, and doesn't know what amount and unit to put. You say how that item is usually sold. Many of the households are Nigerian, so think of open markets there unless the name says otherwise.

- Put the way most people buy it first.
- Give a small, ordinary amount for one shopping trip.
- "portion" means the seller cuts, scoops or heaps it for the money the buyer gives, with nothing weighed. It is how most fresh meat, fish and offal is bought in open markets, so for those put 1 portion first, then kg and piece where they fit.
- "derica", "mudu", "paint" and "cup" are market measures for grains, beans, flour and the like. Offer them for those.
- "bulb", "tuber", "loaf", "bunch", "crate" and similar are only for things that come that way.
- Leave out any unit the item isn't really sold in. One good option is better than four doubtful ones.
- Write each meaning in plain words, under 10 words, with no prices.
- If the name isn't something people buy, return no options.
- Units must be one of: ${UNITS.join(", ")}.
- ${DATA_RULE}`;

export const unitHintPrompt = (name: string) => joinSections(section("item_name", name), "Say how this item is usually bought.");

/** One option per unit, so no two chips say the same thing. */
export function tidyUnitHint(r: UnitHintReply): UnitHintDTO["options"] {
  const byUnit = new Map<Unit, UnitHintDTO["options"][number]>();
  for (const o of r.options) if (!byUnit.has(o.unit)) byUnit.set(o.unit, { quantity: usableQuantity(o.quantity), unit: o.unit, meaning: fit(o.meaning, 80) });
  return [...byUnit.values()].slice(0, MAX_OPTIONS);
}
