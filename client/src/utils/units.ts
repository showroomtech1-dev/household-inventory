/**
 * Mirrors server/src/shared/domain/units.ts. Only units with a fixed ratio convert into each other.
 * Market measures (cup, derica, mudu, paint bucket) differ between sellers, so they never convert.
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
] as const
export type Unit = (typeof UNITS)[number]

const CONVERSIONS: Partial<Record<Unit, [Unit, number]>> = { g: ["kg", 0.001], ml: ["litre", 0.001], dozen: ["piece", 12], tsp: ["tbsp", 1 / 3] }
const IRREGULAR: Partial<Record<Unit, string>> = { loaf: "loaves", bunch: "bunches", dozen: "dozen", derica: "derica", mudu: "mudu", paint: "paint", kg: "kg", g: "g", ml: "ml", tbsp: "tbsp", tsp: "tsp" }

export const baseUnit = (unit: Unit): Unit => CONVERSIONS[unit]?.[0] ?? unit
export const compatible = (a: Unit, b: Unit): boolean => baseUnit(a) === baseUnit(b)
/** The units an amount kept in `unit` can also be written in. */
export const compatibleUnits = (unit: Unit): Unit[] => UNITS.filter((u) => compatible(u, unit))
export const unitLabel = (quantity: number, unit: Unit): string => (quantity === 1 ? unit : (IRREGULAR[unit] ?? `${unit}s`))

const amount = new Intl.NumberFormat("en", { maximumFractionDigits: 3 })
export const formatAmount = (n: number): string => amount.format(n)
export const formatQuantity = (quantity: number, unit: Unit): string => `${formatAmount(quantity)} ${unitLabel(quantity, unit)}`
/** 500 g is 0.5 of its base unit, kg. */
export const inBaseUnits = (quantity: number, unit: Unit): number => quantity * (CONVERSIONS[unit]?.[1] ?? 1)
/** Null when there is no reliable ratio between the two. */
export const convert = (quantity: number, from: Unit, to: Unit): number | null => (from === to ? quantity : compatible(from, to) ? Math.round((inBaseUnits(quantity, from) / inBaseUnits(1, to)) * 1000) / 1000 : null)
