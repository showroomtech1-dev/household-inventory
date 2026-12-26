import { Link } from "react-router-dom"
import type { StockStatus } from "../../types/catalogue.types"
import type { InventorySummary } from "../../types/inventory.types"
import { STOCK_LABELS } from "../../utils/labels"
import { Jar } from "../shared/Jar"

/** The state of the house at a glance: three jars on a shelf, each opening those items. */
export function StockShelf({ stock }: { stock: InventorySummary }) {
  const jars: { status: StockStatus; count: number }[] = [
    { status: "in_stock", count: stock.inStock },
    { status: "running_low", count: stock.runningLow },
    { status: "finished", count: stock.finished },
  ]
  return (
    <div className="rounded-2xl border border-line bg-surface px-2 pt-5 pb-3 shadow-card">
      <div className="grid grid-cols-3">
        {jars.map((j) => (
          <Link key={j.status} to={`/inventory?status=${j.status}`} className="group flex flex-col items-center rounded-xl pt-1 text-center hover:bg-subtle" data-cy={`shelf-${j.status}`}>
            <Jar status={j.status} className="size-15" />
            <span className="mt-1.5 h-1.5 w-full bg-line-strong" aria-hidden />
            <span className="mt-2.5 font-display text-2xl leading-none font-semibold text-fg">{j.count}</span>
            <span className="mt-1 pb-2 text-xs text-fg-muted">{STOCK_LABELS[j.status]}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
