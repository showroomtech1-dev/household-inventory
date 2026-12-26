import type { PricePoint } from "../../types/price.types"
import { compactMoney, formatMoney } from "../../utils/money"
import { PriceChart } from "../charts/PriceChart"

/** Palm oil from the sample household (server/src/modules/sample/domain/sampleData.ts), on fixed dates. */
const BOUGHT: [day: string, market: string, litres: number, paid: number][] = [
  ["2026-08-10", "Mile 3 Market", 2, 3600],
  ["2026-09-13", "Oil Mill Market", 5, 8500],
  ["2026-11-09", "Mile 3 Market", 2, 4200],
  ["2026-12-05", "Oil Mill Market", 4, 7600],
  ["2026-12-20", "Mile 3 Market", 2, 4400],
]
const POINTS: PricePoint[] = BOUGHT.map(([purchasedOn, marketName, quantity, totalPrice]) => ({
  id: purchasedOn,
  tripId: purchasedOn,
  purchasedOn,
  marketId: marketName,
  marketName,
  quantity,
  unit: "litre",
  totalPrice,
  baseUnit: "litre",
  baseUnitPrice: totalPrice / quantity,
}))
const AVERAGE = POINTS.reduce((sum, p) => sum + p.baseUnitPrice, 0) / POINTS.length
const MARKETS = ["Oil Mill Market", "Mile 3 Market"].map((name) => ({ name, latest: POINTS.filter((p) => p.marketName === name).at(-1)!.baseUnitPrice }))
const money = (n: number) => formatMoney(n, "NGN")

/** The app's own price chart, with one item's history in it. */
export function PriceStory() {
  return (
    <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[1fr_1.9fr] lg:items-center">
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-1 lg:gap-7">
        {MARKETS.map((m) => (
          <div key={m.name}>
            <dt className="text-fg-muted">{m.name}</dt>
            <dd className="mt-1 font-sans text-4xl font-bold tracking-tight sm:text-5xl">{money(m.latest)}</dd>
            <dd className="mt-1 text-sm text-fg-muted">for a litre, last time</dd>
          </div>
        ))}
      </dl>
      <div className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-6">
        <p className="mb-3 font-semibold">Palm oil, price for 1 litre</p>
        <PriceChart title="Palm oil, price for 1 litre" points={POINTS} average={AVERAGE} format={money} axisFormat={(n) => compactMoney(n, "NGN")} />
        <p className="mt-3 text-sm text-fg-muted">Example prices. Yours come from your own trips.</p>
      </div>
    </div>
  )
}
