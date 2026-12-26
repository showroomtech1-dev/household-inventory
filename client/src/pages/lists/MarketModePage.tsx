import { CloudOff, Plus, X } from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { AddItemForm } from "../../components/lists/AddItemForm"
import { CompleteListDialog } from "../../components/lists/CompleteListDialog"
import { MarketRow } from "../../components/lists/MarketRow"
import { Button, ButtonLink, IconButton } from "../../components/shared/Button"
import { ProgressBar } from "../../components/shared/Display"
import { Modal } from "../../components/shared/Modal"
import { MarketSelect } from "../../components/shared/Pickers"
import { EmptyState, ErrorState, Spinner } from "../../components/shared/States"
import { useAuth } from "../../contexts/AuthContext"
import { useCan } from "../../hooks/useCan"
import { useList, useListMarket } from "../../hooks/useLists"
import { useOnline } from "../../hooks/useOnline"
import { usePurchases } from "../../hooks/usePurchases"
import { useWakeLock } from "../../hooks/useWakeLock"
import type { PurchaseInput, ShoppingListItem } from "../../types/list.types"
import { groupByCategory } from "../../utils/groupItems"
import { plural } from "../../utils/labels"
import { formatMoney } from "../../utils/money"

/** The list as you walk round the market: one hand, big targets, the total always in view, and no need for signal. */
export default function MarketModePage() {
  const { id = "" } = useParams()
  const { currency, me } = useAuth()
  const can = useCan()
  const finishes = can("trip.manage")
  const query = useList(id)
  const { list, setPurchase, unsaved, pending } = usePurchases(id, query.data)
  const setMarket = useListMarket(id)
  const online = useOnline()
  /** The row whose price is being entered. It stays where it was until that's done, so nothing jumps under the thumb. */
  const [openId, setOpenId] = useState<string | null>(null)
  const [dialog, setDialog] = useState<"add" | "finish" | null>(null)
  useWakeLock()
  useEffect(() => {
    document.title = "Market Mode · HomeStock"
  }, [])

  const onTick = useCallback(
    (item: ShoppingListItem, purchased: boolean) => {
      setPurchase(item.id, { purchased })
      setOpenId((current) => (purchased ? item.id : current === item.id ? null : current))
    },
    [setPurchase],
  )
  const onSave = useCallback((lineId: string, input: PurchaseInput) => setPurchase(lineId, input), [setPurchase])
  const items = list?.items
  const groups = useMemo(() => groupByCategory((items ?? []).filter((i) => !i.purchasedAt || i.id === openId)), [items, openId])

  if (query.loading) return <Spinner label="Opening your list" />
  if (!list || list.status === "completed")
    return (
      <main className="mx-auto grid min-h-dvh max-w-md place-content-center gap-3 p-4">
        {list ? (
          <EmptyState
            title="This list is finished"
            message="The trip has been saved."
            action={<ButtonLink to={list.tripId && can("trip.read") ? `/history/${list.tripId}` : "/lists"}>{list.tripId && can("trip.read") ? "View the trip" : "Back to lists"}</ButtonLink>}
          />
        ) : (
          <ErrorState message={query.error ?? "This list was deleted."} onRetry={query.refresh} />
        )}
        <ButtonLink to="/lists" variant="ghost">
          All shopping lists
        </ButtonLink>
      </main>
    )
  const bought = list.items.filter((i) => i.purchasedAt && i.id !== openId)
  const left = list.itemCount - list.purchasedCount
  const row = (i: ShoppingListItem) => <MarketRow key={i.id} item={i} currency={currency} open={i.id === openId} onTick={onTick} onOpen={setOpenId} onSave={onSave} />

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="safe-top sticky top-0 z-20 bg-deep text-on-deep">
        <div className="mx-auto max-w-2xl px-4 pt-2.5 pb-3.5">
          <div className="flex items-center gap-2">
            <Link to={`/lists/${id}`} aria-label="Leave Market Mode" className="-ml-2 grid size-11 shrink-0 place-items-center rounded-xl hover:bg-deep-raised" data-cy="market-exit">
              <X className="size-6" aria-hidden />
            </Link>
            <h1 className="min-w-0 flex-1 truncate font-display text-lg font-semibold">{list.name}</h1>
            <IconButton label="Add an item" onClick={() => setDialog("add")} className="size-11 text-on-deep hover:bg-deep-raised hover:text-on-deep" data-cy="market-add">
              <Plus className="size-6" aria-hidden />
            </IconButton>
          </div>
          {can("list.manage") ? (
            <MarketSelect
              hideLabel
              label="Where are you shopping?"
              placeholder="Where are you shopping?"
              value={list.marketId ?? ""}
              onChange={(marketId) => setMarket.run(marketId || null)}
              creatable
              className="mt-1.5"
              data-cy="market-select"
            />
          ) : (
            list.marketName && <p className="mt-1 text-sm text-on-deep-muted">{list.marketName}</p>
          )}
          <div className="mt-3 flex items-center justify-between gap-3 text-sm">
            <span>
              <strong className="font-semibold">{left}</strong> to buy
            </span>
            <span>
              <strong className="font-semibold">{list.purchasedCount}</strong> bought
            </span>
          </div>
          <ProgressBar value={list.purchasedCount} max={list.itemCount} label="Items bought" className="mt-1.5 bg-deep-raised" barClassName="bg-accent" />
        </div>
        {me?.viewingSample && <p className="bg-accent px-4 py-1 text-center text-xs font-semibold text-on-accent">Sample data. Not your real list.</p>}
        {(!online || unsaved > 0) && (
          <p role="status" className="flex items-center justify-center gap-2 bg-accent px-4 py-1.5 text-center text-sm font-medium text-on-accent">
            <CloudOff className="size-4 shrink-0" aria-hidden />
            {unsaved > 0 ? `No signal. ${plural(unsaved, "item")} kept on this phone.` : "No signal. Carry on, your ticks are kept on this phone."}
          </p>
        )}
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-3 pt-4 pb-32">
        {list.itemCount === 0 && <EmptyState title="Nothing to buy yet" message="Add the first item to this list." action={<Button onClick={() => setDialog("add")}>Add an item</Button>} />}
        {list.itemCount > 0 && !groups.length && (
          <div className="mb-6 rounded-3xl bg-success-soft p-6 text-center">
            <p className="font-display text-xl font-semibold text-success">Everything's bought</p>
            <p className="mt-1 text-sm text-fg-muted">{finishes ? "Finish shopping to save this trip." : "An owner or manager can finish the list and save the trip."}</p>
          </div>
        )}
        {groups.map((g) => (
          <section key={g.name} className="mb-5">
            <h2 className="mb-2 px-1 text-sm font-semibold text-fg-muted">{g.name}</h2>
            <ul className="space-y-2">{g.items.map(row)}</ul>
          </section>
        ))}
        {bought.length > 0 && (
          <section>
            <h2 className="mb-2 px-1 text-sm font-semibold text-fg-muted">Bought ({bought.length})</h2>
            <ul className="space-y-2">{bought.map(row)}</ul>
          </section>
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] shadow-pop">
        <div className="mx-auto flex max-w-2xl items-center gap-4 px-4 py-3">
          <div className="min-w-0 flex-1" aria-live="polite">
            <p className="text-xs text-fg-muted">Total so far</p>
            <p className="truncate font-display text-2xl leading-tight font-semibold text-fg" data-cy="market-total">
              {formatMoney(list.spent, currency)}
            </p>
          </div>
          {finishes && (
            <Button size="lg" disabled={list.purchasedCount === 0} onClick={() => setDialog("finish")} data-cy="market-finish">
              Finish
            </Button>
          )}
        </div>
      </div>
      <Modal open={dialog === "add"} onClose={() => setDialog(null)} title="Add an item" data-cy="market-add-dialog">
        <AddItemForm listId={id} />
      </Modal>
      <CompleteListDialog open={dialog === "finish"} list={list} pending={pending} onClose={() => setDialog(null)} />
    </div>
  )
}
