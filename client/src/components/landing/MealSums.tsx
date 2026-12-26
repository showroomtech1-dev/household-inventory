import { Check } from "lucide-react"
import { useState } from "react"
import { cn } from "../../utils/cn"
import { formatQuantity, type Unit } from "../../utils/units"

/** The main ingredients of three meals in server/src/modules/meals/domain/templates.ts. */
const MEALS: { name: string; needs: [name: string, quantity: number, unit: Unit][] }[] = [
  {
    name: "Jollof Rice",
    needs: [
      ["Rice", 1, "kg"],
      ["Onion", 3, "bulb"],
      ["Groundnut oil", 0.3, "litre"],
      ["Seasoning cubes", 1, "pack"],
      ["Chicken", 1, "kg"],
    ],
  },
  {
    name: "Fried Rice",
    needs: [
      ["Rice", 1, "kg"],
      ["Onion", 2, "bulb"],
      ["Groundnut oil", 0.25, "litre"],
      ["Seasoning cubes", 1, "pack"],
      ["Carrots", 5, "piece"],
    ],
  },
  {
    name: "Egusi Soup",
    needs: [
      ["Onion", 2, "bulb"],
      ["Egusi", 2, "cup"],
      ["Palm oil", 1, "bottle"],
      ["Meat", 1, "kg"],
    ],
  },
]
const AT_HOME: Record<string, number> = { Rice: 1.5, Onion: 1, "Groundnut oil": 1, Egusi: 2 }
const round = (n: number) => Math.round(n * 1000) / 1000

/** The meal plan's own sum: add up what the meals share, then take away what's at home. */
export function MealSums() {
  const [chosen, setChosen] = useState(["Jollof Rice", "Fried Rice"])
  const toggle = (name: string) => setChosen((all) => (all.includes(name) ? all.filter((n) => n !== name) : [...all, name]))
  const totals = new Map<string, { need: number; unit: Unit }>()
  for (const meal of MEALS.filter((m) => chosen.includes(m.name))) for (const [name, quantity, unit] of meal.needs) totals.set(name, { need: round((totals.get(name)?.need ?? 0) + quantity), unit })
  const rows = [...totals].map(([name, { need, unit }]) => ({ name, need, unit, home: AT_HOME[name] ?? 0, buy: Math.max(0, round(need - (AT_HOME[name] ?? 0))) }))

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Meals to cook">
        {MEALS.map((m) => {
          const on = chosen.includes(m.name)
          return (
            <button
              key={m.name}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(m.name)}
              className={cn("flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors", on ? "border-brand bg-brand text-on-brand" : "border-control bg-surface text-fg hover:bg-subtle")}
              data-cy="landing-meal"
            >
              {on && <Check className="size-4" strokeWidth={3} aria-hidden />}
              {m.name}
            </button>
          )
        })}
      </div>
      <div className="mt-5 rounded-2xl border border-line bg-surface px-4 py-2 shadow-card sm:px-6">
        {rows.length ? (
          <table className="w-full text-left text-sm sm:text-base">
            <caption className="sr-only">What to buy for the chosen meals</caption>
            <thead>
              <tr className="text-sm text-fg-muted">
                <th className="py-3 font-medium">Ingredient</th>
                <th className="py-3 pl-2 font-medium">Needed</th>
                <th className="py-3 pl-2 font-medium">At home</th>
                <th className="py-3 pl-2 text-right font-medium">Buy</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className="border-t border-line">
                  <th className="py-3 font-semibold">{r.name}</th>
                  <td className="py-3 pl-2 text-fg-muted">{formatQuantity(r.need, r.unit)}</td>
                  <td className="py-3 pl-2 text-fg-muted">{r.home ? formatQuantity(r.home, r.unit) : "None"}</td>
                  <td className={cn("py-3 pl-2 text-right font-semibold", r.buy ? "text-link" : "text-success")}>{r.buy ? formatQuantity(r.buy, r.unit) : "Enough"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="py-8 text-center text-sm text-fg-muted">Choose a meal to see what it needs.</p>
        )}
      </div>
      <p className="mt-3 text-sm text-fg-muted">An example, showing the main ingredients. You can change every amount.</p>
    </div>
  )
}
