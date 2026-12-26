import { CloudOff } from "lucide-react"
import { useState } from "react"
import { cn } from "../../utils/cn"
import { formatMoney } from "../../utils/money"
import { Tick } from "../lists/ListItemRow"
import { ProgressBar } from "../shared/Display"

const ROWS = [
  { name: "Rice", quantity: "5 kg", last: "₦11,000 for 5 kg", price: 12000 },
  { name: "Palm oil", quantity: "2 litres", last: "₦4,200 for 2 litres", price: 4400 },
  { name: "Crayfish", quantity: "1 cup", last: "₦3,500 for 2 cups", price: 2100 },
  { name: "Tomatoes", quantity: "15 pieces", last: "₦4,500 for 25 pieces", price: 3300 },
]

/** Market Mode in miniature. The rows tick, and the total follows. */
export function MarketPhone() {
  const [bought, setBought] = useState(["Rice"])
  const total = ROWS.reduce((sum, r) => sum + (bought.includes(r.name) ? r.price : 0), 0)
  return (
    <div className="mx-auto w-full max-w-90 rounded-[2.75rem] bg-fg p-2.5 shadow-modal dark:bg-line-strong" role="group" aria-label="Example of a list in Market Mode">
      <div className="overflow-hidden rounded-[2.15rem] bg-canvas">
        <div className="bg-deep px-5 pt-6 pb-4 text-on-deep">
          <p className="font-display text-lg font-semibold">Weekend market run</p>
          <p className="text-sm text-on-deep-muted">Mile 3 Market</p>
          <div className="mt-3 flex justify-between text-sm">
            <span>
              <strong className="font-semibold">{ROWS.length - bought.length}</strong> to buy
            </span>
            <span>
              <strong className="font-semibold">{bought.length}</strong> bought
            </span>
          </div>
          <ProgressBar value={bought.length} max={ROWS.length} label="Items bought" className="mt-1.5 bg-deep-raised" barClassName="bg-accent" />
        </div>
        <p className="flex items-center justify-center gap-2 bg-accent px-4 py-2 text-sm font-medium text-on-accent">
          <CloudOff className="size-4 shrink-0" aria-hidden />
          No signal. Ticks are kept on this phone.
        </p>
        <ul className="space-y-2 p-3">
          {ROWS.map((r) => {
            const on = bought.includes(r.name)
            return (
              <li key={r.name} className={cn("flex min-h-21 items-center rounded-2xl border border-line pr-4", on ? "bg-subtle" : "bg-surface")}>
                <Tick large checked={on} label={on ? `${r.name}, bought. Put it back` : `Mark ${r.name} as bought`} onChange={(v) => setBought((all) => (v ? [...all, r.name] : all.filter((n) => n !== r.name)))} />
                <span className="min-w-0 flex-1 py-2.5">
                  <span className={cn("block text-lg leading-snug font-semibold", on && "text-fg-muted")}>{r.name}</span>
                  <span className="block text-sm text-fg-muted">{r.quantity}</span>
                  {!on && <span className="block text-xs text-fg-subtle">Last {r.last}</span>}
                </span>
                {on && <span className="animate-fade-in font-semibold">{formatMoney(r.price, "NGN")}</span>}
              </li>
            )
          })}
        </ul>
        <div className="border-t border-line bg-surface px-5 pt-3 pb-6" aria-live="polite">
          <p className="text-xs text-fg-muted">Total so far</p>
          <p className="font-sans text-2xl leading-tight font-bold">{formatMoney(total, "NGN")}</p>
        </div>
      </div>
    </div>
  )
}
