import { useState } from "react"
import type { StockStatus } from "../../types/catalogue.types"
import { cn } from "../../utils/cn"
import { STOCK_LABELS } from "../../utils/labels"
import { formatQuantity, type Unit } from "../../utils/units"
import { Jar } from "../shared/Jar"
import { GlassJar, type JarLook } from "./GlassJar"

interface ShelfItem extends JarLook {
  name: string
  unit: Unit
  /** What each tap leaves, from full to finished. The third is at the item's minimum. */
  amounts: [number, number, number, 0]
}
const ITEMS: ShelfItem[] = [
  { name: "Rice", unit: "kg", amounts: [5, 3, 1.5, 0], fill: "#fbeed6", w: 92, h: 122 },
  { name: "Palm oil", unit: "litre", amounts: [3, 2, 1, 0], fill: "#dd5530", w: 62, h: 136 },
  { name: "Garri", unit: "paint", amounts: [1.5, 1, 0.5, 0], fill: "#f2c750", w: 88, h: 100 },
  { name: "Beans", unit: "kg", amounts: [4, 2, 1, 0], fill: "#b0693f", w: 80, h: 108 },
  { name: "Egusi", unit: "cup", amounts: [4, 2, 1, 0], fill: "#f0dfa6", w: 72, h: 88 },
  { name: "Crayfish", unit: "cup", amounts: [2, 1, 0.5, 0], fill: "#ea8d63", w: 78, h: 118 },
]
const FULLNESS = [0.88, 0.56, 0.2, 0]
const STATUS: StockStatus[] = ["in_stock", "in_stock", "running_low", "finished"]
/** Opens part-way through a normal week, so the list already has something to say. */
const START = [0, 1, 2, 3, 0, 2]

/** The idea in one picture: use something up on the shelf and it turns up under what to buy. */
export function PantryShelf() {
  const [steps, setSteps] = useState(START)
  const use = (at: number) => setSteps((all) => all.map((s, i) => (i === at ? (s + 1) % 4 : s)))
  const needed = ITEMS.map((item, i) => ({ ...item, status: STATUS[steps[i]], left: item.amounts[steps[i]] })).filter((n) => n.status !== "in_stock")
  return (
    <div>
      <ul className="grid grid-cols-3 gap-y-5" aria-label="Example shelf">
        {ITEMS.map((item, i) => {
          const finished = steps[i] === 3
          const amount = finished ? STOCK_LABELS.finished : formatQuantity(item.amounts[steps[i]], item.unit)
          return (
            <li key={item.name}>
              <button
                type="button"
                onClick={() => use(i)}
                aria-label={`${item.name}, ${amount}. ${finished ? "Restock it" : "Use some"}`}
                className="group block w-full rounded-t-2xl text-center focus-visible:outline-accent"
                data-cy={`landing-jar-${i}`}
              >
                <span className="mx-auto block h-28 w-24 transition-transform duration-200 sm:h-35 sm:w-30 group-hover:-translate-y-1 group-active:translate-y-0">
                  <GlassJar fill={item.fill} w={item.w} h={item.h} level={FULLNESS[steps[i]]} />
                </span>
                {/* One pixel over its neighbour, so the shelf reads as a single board. */}
                <span className="-mr-px block h-2 bg-on-deep" />
                <span className="mt-2 block text-sm font-semibold">{item.name}</span>
                <span className={cn("block text-sm", STATUS[steps[i]] === "in_stock" ? "text-on-deep-muted" : "font-semibold text-accent")}>{amount}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-4 text-center text-sm text-on-deep-muted">Tap a jar to use some. Tap an empty one to restock it.</p>
      <div className="mt-4 rounded-2xl bg-surface p-4 text-fg" aria-live="polite">
        <p className="font-display text-lg font-semibold">You may need to buy</p>
        <ul className="mt-2 grid min-h-22 content-start gap-x-4 sm:grid-cols-2">
          {needed.map((n) => (
            <li key={n.name} className="flex h-11 animate-pop-in items-center gap-2.5">
              <Jar status={n.status} />
              <span className="text-sm">
                <span className="font-semibold">{n.name}</span> <span className="text-fg-muted">{n.left ? `${formatQuantity(n.left, n.unit)} left` : "finished"}</span>
              </span>
            </li>
          ))}
          {!needed.length && <li className="py-2 text-sm text-fg-muted">Nothing. The shelf is full.</li>}
        </ul>
      </div>
    </div>
  )
}
