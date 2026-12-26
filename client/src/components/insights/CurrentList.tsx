import { ArrowRight, Plus, ShoppingBasket } from "lucide-react"
import { useAuth } from "../../contexts/AuthContext"
import type { ShoppingListSummary } from "../../types/list.types"
import { relativeDay } from "../../utils/formatDate"
import { plural } from "../../utils/labels"
import { formatMoney } from "../../utils/money"
import { Button, ButtonLink } from "../shared/Button"
import { ProgressBar } from "../shared/Display"

/** The list being worked on now, with the way into Market Mode. */
export function CurrentList({ list, pending, onCreate }: { list: ShoppingListSummary | null; pending: number; /** Left out for someone who can't start a list. */ onCreate?: () => void }) {
  const { currency, timeZone } = useAuth()
  if (!list)
    return (
      <div className="rounded-3xl bg-deep p-6 text-on-deep sm:p-7">
        <h2 className="font-display text-2xl font-semibold">No shopping list yet</h2>
        <p className="mt-1.5 max-w-md text-sm text-on-deep-muted">
          {onCreate ? "Start one here, or choose the meals you want to cook and let their ingredients fill it." : "An owner or manager can start one. Adding something from household stock starts one too."}
        </p>
        {onCreate && (
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Button variant="accent" onClick={onCreate} icon={<Plus className="size-4.5" aria-hidden />} data-cy="dashboard-create-list">
              Create a list
            </Button>
            <ButtonLink to="/meals" className="bg-deep-raised text-on-deep hover:bg-deep-raised/70">
              Plan from meals
            </ButtonLink>
          </div>
        )}
      </div>
    )
  const left = list.itemCount - list.purchasedCount
  const others = pending - left
  return (
    <div className="rounded-3xl bg-deep p-6 text-on-deep sm:p-7">
      <p className="text-sm text-on-deep-muted">
        {list.name}
        {list.plannedFor && `, ${relativeDay(list.plannedFor, timeZone).toLowerCase()}`}
        {list.marketName && ` at ${list.marketName}`}
      </p>
      <h2 className="mt-1 font-display text-4xl leading-tight font-semibold sm:text-5xl">{list.itemCount === 0 ? "Nothing on it yet" : left === 0 ? "Everything bought" : `${plural(left, "item")} to buy`}</h2>
      {list.itemCount > 0 && (
        <>
          <ProgressBar value={list.purchasedCount} max={list.itemCount} label="Items bought" className="mt-5 bg-deep-raised" barClassName="bg-accent" />
          <p className="mt-2 text-sm text-on-deep-muted">
            {list.purchasedCount} of {list.itemCount} bought{list.spent > 0 && `, ${formatMoney(list.spent, currency)} so far`}
            {others > 0 && `. ${plural(others, "more item")} on other lists`}
          </p>
        </>
      )}
      <div className="mt-6 flex flex-wrap gap-2.5">
        {list.itemCount > 0 && (
          <ButtonLink to={`/lists/${list.id}/market`} variant="accent" icon={<ShoppingBasket className="size-4.5" aria-hidden />} data-cy="dashboard-market-mode">
            Start shopping
          </ButtonLink>
        )}
        <ButtonLink to={`/lists/${list.id}`} className="bg-deep-raised text-on-deep hover:bg-deep-raised/70" data-cy="dashboard-open-list">
          Open list <ArrowRight className="size-4" aria-hidden />
        </ButtonLink>
      </div>
    </div>
  )
}
