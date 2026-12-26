/**
 * Units and safe conversion. Only units with a fixed, universal ratio convert into each other.
 * Market measures (cup, derica, mudu, paint bucket, bunch…) differ from seller to seller, so each stands alone:
 * we never guess that "2 cups" equals some number of kilograms.
 */
export const UNITS = [
  "kg",
  "g",
  "litre",
  "ml",
  "piece",
  "dozen",
  "tbsp",
  "tsp",
  "cup",
  "derica",
  "mudu",
  "paint",
  "bottle",
  "pack",
  "sachet",
  "tin",
  "bunch",
  "bulb",
  "tuber",
  "loaf",
  "roll",
  "bar",
  "bag",
  "carton",
  "crate",
  "basket",
  "bowl",
  "cube",
  "portion",
] as const;
export type Unit = (typeof UNITS)[number];

/** unit → [base unit, how many base units it holds] */
const CONVERSIONS: Partial<Record<Unit, [Unit, number]>> = {
  g: ["kg", 0.001],
  ml: ["litre", 0.001],
  dozen: ["piece", 12],
  tsp: ["tbsp", 1 / 3],
};

const IRREGULAR: Partial<Record<Unit, string>> = { loaf: "loaves", bunch: "bunches", dozen: "dozen", derica: "derica", mudu: "mudu", paint: "paint", kg: "kg", g: "g", ml: "ml", tbsp: "tbsp", tsp: "tsp" };

export const baseUnit = (unit: Unit): Unit => CONVERSIONS[unit]?.[0] ?? unit;
export const toBase = (quantity: number, unit: Unit): number => quantity * (CONVERSIONS[unit]?.[1] ?? 1);
export const compatible = (a: Unit, b: Unit): boolean => baseUnit(a) === baseUnit(b);

export const round3 = (n: number) => Math.round(n * 1000) / 1000;

/** Converts between units, or returns null when there is no reliable ratio. */
export function convert(quantity: number, from: Unit, to: Unit): number | null {
  if (from === to) return quantity;
  if (!compatible(from, to)) return null;
  return round3(toBase(quantity, from) / toBase(1, to));
}

export function describeQuantity(quantity: number, unit: Unit): string {
  const label = quantity === 1 ? unit : (IRREGULAR[unit] ?? `${unit}s`);
  return `${round3(quantity)} ${label}`;
}
