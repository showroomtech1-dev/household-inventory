import { type Unit, round3, UNITS } from "../../../shared/domain/units";
import { fit, looseChoice, looseNumber, looseText } from "./lenient";

/** What all three drafts share: reading item lines, and never trusting them. */
const UNIT_ALIASES: Record<string, Unit> = {
  kilogram: "kg",
  kilo: "kg",
  gram: "g",
  gm: "g",
  l: "litre",
  liter: "litre",
  ltr: "litre",
  millilitre: "ml",
  milliliter: "ml",
  pc: "piece",
  pcs: "piece",
  unit: "piece",
  whole: "piece",
  each: "piece",
  tablespoon: "tbsp",
  teaspoon: "tsp",
  "paint bucket": "paint",
  packet: "pack",
  can: "tin",
  loaves: "loaf",
  clove: "piece",
  ball: "piece",
  wrap: "piece",
  "": "piece",
};
export const itemName = looseText;
export const itemQuantity = looseNumber;
export const itemUnit = looseChoice<Unit>(UNITS, "piece", UNIT_ALIASES);

const MAX_QUANTITY = 1_000_000;
/** An amount the form will accept. 1 when the model had none, which the draft then marks as suggested. */
export const usableQuantity = (n: number | null): number => (n && round3(n) > 0 ? Math.min(round3(n), MAX_QUANTITY) : 1);

export const NAME_MAX = 120;
export const cleanName = (name: string) => fit(name, NAME_MAX);

export const UNIT_RULE = `Units must be one of: ${UNITS.join(", ")}. "derica", "mudu" and "paint" are Nigerian market measures: use them only when the person does. Use "piece" for things that are counted.`;

/** Shared JSON Schema parts. */
export const text = (description: string) => ({ type: "string", description });
export const number = (description: string) => ({ type: "number", description });
export const flag = (description: string) => ({ type: "boolean", description });
export const list = (items: object, description: string) => ({ type: "array", items, description });
export const object = (properties: Record<string, object>) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
export const itemProperties = {
  name: text("The item on its own, singular where natural, without amounts, brands or prices. Copy the spelling from <known_items> when it is the same thing."),
  quantity: number("The amount as a number. -1 when it isn't known."),
  unit: { type: "string", enum: [...UNITS], description: "The unit the amount is in." },
};
export const notes = (items: string[], max: number, length = 200) => [...new Set(items.map((q) => fit(q, length)).filter(Boolean))].slice(0, max);
