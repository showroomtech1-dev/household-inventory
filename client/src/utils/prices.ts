import type { LastPurchase } from "../types/catalogue.types"
import { formatDay } from "./formatDate"
import { formatMoney, formatPercent } from "./money"
import { baseUnit, compatible, inBaseUnits, type Unit } from "./units"

const perBase = (total: number, quantity: number, unit: Unit) => total / inBaseUnits(quantity, unit)

/** Sets a price being typed against the last one paid. Says nothing about change when the units can't be compared. */
export function comparePrice(now: { price: number; quantity: number; unit: Unit }, last: LastPurchase | null, currency: string): string | null {
  if (!(now.price > 0) || !(now.quantity > 0)) return null
  const each = perBase(now.price, now.quantity, now.unit)
  const rate = `${formatMoney(Math.round(each * 100) / 100, currency)} per ${baseUnit(now.unit)}`
  if (!last?.totalPrice || !compatible(now.unit, last.unit)) return `${rate}.`
  const before = perBase(last.totalPrice, last.quantity, last.unit)
  const percent = ((each - before) / before) * 100
  const when = `on ${formatDay(last.purchasedOn, "d MMM")} at ${last.marketName}`
  if (Math.abs(percent) < 0.5) return `${rate}, the same as ${when}.`
  return `${rate}, ${formatPercent(percent)} on what you paid ${when}.`
}
