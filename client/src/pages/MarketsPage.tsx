import { MapPin, Pencil, Plus, Store, Trash2 } from "lucide-react"
import { memo, useState } from "react"
import { Link } from "react-router-dom"
import { MarketForm } from "../components/markets/MarketForm"
import { Button } from "../components/shared/Button"
import { SearchInput } from "../components/shared/Field"
import { Page, PageHeader, Toolbar } from "../components/shared/Layout"
import { Menu } from "../components/shared/Menu"
import { ConfirmDialog } from "../components/shared/Modal"
import { Pagination } from "../components/shared/Navigation"
import { CardSkeletons, EmptyState, QueryState } from "../components/shared/States"
import { useAuth } from "../contexts/AuthContext"
import { useDebounce } from "../hooks/useDebounce"
import { useMarketActions, useMarkets } from "../hooks/useMarkets"
import type { Market } from "../types/market.types"
import { relativeDay } from "../utils/formatDate"
import { MARKET_LABELS, plural } from "../utils/labels"
import { formatMoney } from "../utils/money"

const MarketCard = memo(({ market: m, onEdit, onRemove }: { market: Market; onEdit: (m: Market) => void; onRemove: (m: Market) => void }) => {
  const { currency, timeZone } = useAuth()
  return (
    <li className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-card" data-cy="market-card">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg leading-snug font-semibold break-words">{m.name}</h2>
          <p className="mt-0.5 text-sm text-fg-muted">{MARKET_LABELS[m.kind]}</p>
        </div>
        <span className="-mt-1.5 -mr-2.5">
          <Menu
            label={`Options for ${m.name}`}
            items={[
              { label: "Edit", icon: <Pencil aria-hidden />, onSelect: () => onEdit(m), "data-cy": "market-edit" },
              { label: "Remove", icon: <Trash2 aria-hidden />, onSelect: () => onRemove(m), destructive: true, "data-cy": "market-remove" },
            ]}
          />
        </span>
      </div>
      {m.location && (
        <p className="mt-2.5 flex items-center gap-1.5 text-sm text-fg-muted">
          <MapPin className="size-4 shrink-0" aria-hidden />
          {m.location}
        </p>
      )}
      {m.description && <p className="mt-2 text-sm text-fg-muted">{m.description}</p>}
      <div className="mt-auto flex items-end justify-between gap-3 pt-5 text-sm">
        <span className="text-fg-muted">
          {m.tripCount ? plural(m.tripCount, "trip") : "Not visited yet"}
          {m.lastVisitedOn && <span className="block text-xs">Last: {relativeDay(m.lastVisitedOn, timeZone)}</span>}
        </span>
        {m.tripCount > 0 && (
          <Link to={`/history?market=${m.id}`} className="-my-2 flex min-h-11 flex-col justify-center text-right font-semibold text-link hover:underline" data-cy="market-trips">
            {formatMoney(m.totalSpent, currency)}
            <span className="block text-xs font-medium">See trips</span>
          </Link>
        )}
      </div>
    </li>
  )
})
MarketCard.displayName = "MarketCard"

export default function MarketsPage() {
  const [search, setSearch] = useState("")
  const debounced = useDebounce(search)
  const markets = useMarkets(debounced || undefined)
  const { remove } = useMarketActions()
  const [form, setForm] = useState<{ market: Market | null } | null>(null)
  const [removing, setRemoving] = useState<Market | null>(null)
  const add = (
    <Button onClick={() => setForm({ market: null })} icon={<Plus className="size-4.5" aria-hidden />} data-cy="add-market">
      Add market
    </Button>
  )
  return (
    <Page>
      <PageHeader title="Markets" description="Where you shop. Open any item in the price tracker to compare what each one charged." actions={add} />
      {(markets.items.length > 0 || debounced) && (
        <Toolbar>
          <SearchInput label="Search markets" value={search} onChange={setSearch} className="sm:max-w-sm sm:flex-1" data-cy="market-search" />
        </Toolbar>
      )}
      <QueryState
        loading={markets.loading}
        error={markets.error}
        onRetry={markets.refresh}
        empty={!markets.items.length}
        skeleton={<CardSkeletons count={3} />}
        emptyState={
          debounced ? (
            <EmptyState icon={<Store aria-hidden />} title="No market matches" message={`Nothing is called “${debounced}”.`} />
          ) : (
            <EmptyState icon={<Store aria-hidden />} title="No markets yet" message="Add the places you buy from, so prices can be compared between them." action={add} />
          )
        }
      >
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {markets.items.map((m) => (
            <MarketCard key={m.id} market={m} onEdit={(market) => setForm({ market })} onRemove={setRemoving} />
          ))}
        </ul>
        <Pagination {...markets} />
      </QueryState>
      <MarketForm open={form !== null} market={form?.market} onClose={() => setForm(null)} />
      <ConfirmDialog
        open={removing !== null}
        title={`Remove ${removing?.name ?? "this market"}?`}
        message="It leaves your list of markets. Past trips and prices from it are kept."
        confirmLabel="Remove"
        destructive
        loading={remove.loading}
        onCancel={() => setRemoving(null)}
        onConfirm={() => removing && remove.run(removing.id, { onSuccess: () => setRemoving(null) })}
      />
    </Page>
  )
}
