import { ChevronRight, Tag } from "lucide-react"
import { memo, useState } from "react"
import { Link } from "react-router-dom"
import { PriceChangeText } from "../../components/shared/Display"
import { SearchInput, Select } from "../../components/shared/Field"
import { ButtonLink } from "../../components/shared/Button"
import { Page, PageHeader, RowList, Toolbar } from "../../components/shared/Layout"
import { Pagination } from "../../components/shared/Navigation"
import { CategorySelect } from "../../components/shared/Pickers"
import { EmptyState, QueryState } from "../../components/shared/States"
import { useAuth } from "../../contexts/AuthContext"
import { useDebounce } from "../../hooks/useDebounce"
import { usePrices } from "../../hooks/useInsights"
import type { PriceSort, PriceSummary } from "../../types/price.types"
import { relativeDay } from "../../utils/formatDate"
import { formatMoney } from "../../utils/money"

const SORTS: { value: PriceSort; label: string }[] = [
  { value: "recent", label: "Bought most recently" },
  { value: "increase", label: "Biggest rise" },
  { value: "decrease", label: "Biggest drop" },
  { value: "name", label: "Name" },
]
const PriceRow = memo(({ price: p }: { price: PriceSummary }) => {
  const { currency, timeZone } = useAuth()
  return (
    <li>
      <Link to={`/prices/${p.itemId}`} className="flex items-center gap-3 py-3.5 pr-3 pl-4 hover:bg-subtle" data-cy="price-row">
        <span className="min-w-0 flex-1">
          <span className="block font-semibold break-words text-fg">{p.name}</span>
          <span className="block text-xs text-fg-muted">
            {p.marketName}, {relativeDay(p.purchasedOn, timeZone)}
          </span>
          {p.records > 1 && (
            <span className="block text-xs text-fg-subtle">
              {formatMoney(p.lowest, currency)} to {formatMoney(p.highest, currency)} over {p.records} purchases
            </span>
          )}
        </span>
        <span className="shrink-0 text-right">
          <span className="block font-semibold text-fg">
            {formatMoney(p.latest, currency)} <span className="text-sm font-normal text-fg-muted">/ {p.baseUnit}</span>
          </span>
          <PriceChangeText change={p.change} currency={currency} showAmount={false} />
        </span>
        <ChevronRight className="size-4.5 shrink-0 text-fg-subtle" aria-hidden />
      </Link>
    </li>
  )
})
PriceRow.displayName = "PriceRow"

export default function PricesPage() {
  const [search, setSearch] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [sort, setSort] = useState<PriceSort>("recent")
  const debounced = useDebounce(search)
  const prices = usePrices({ search: debounced || undefined, categoryId: categoryId || undefined, sort })
  const filtered = Boolean(debounced || categoryId)
  return (
    <Page>
      <PageHeader title="Price tracker" description="What you paid for one unit, from your own shopping. The change is against the purchase before." />
      <Toolbar className="grid grid-cols-2 sm:grid-cols-[minmax(0,1fr)_13rem_13rem]">
        <SearchInput label="Search items" value={search} onChange={setSearch} className="col-span-2 sm:col-span-1" data-cy="price-search" />
        <CategorySelect hideLabel placeholder="All categories" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} data-cy="price-category" />
        <Select label="Sort by" hideLabel options={SORTS} value={sort} onChange={(e) => setSort(e.target.value as PriceSort)} data-cy="price-sort" />
      </Toolbar>
      <QueryState
        loading={prices.loading}
        error={prices.error}
        onRetry={prices.refresh}
        empty={!prices.items.length}
        emptyState={
          filtered ? (
            <EmptyState icon={<Tag aria-hidden />} title="Nothing matches" message="No priced item fits that search." />
          ) : (
            <EmptyState
              icon={<Tag aria-hidden />}
              title="No prices yet"
              message="Enter what you paid while shopping, or record a past trip, and each item's price builds up here."
              action={<ButtonLink to="/history/new">Record a trip</ButtonLink>}
            />
          )
        }
      >
        <RowList aria-label="Prices">
          {prices.items.map((p) => (
            <PriceRow key={`${p.itemId}-${p.baseUnit}`} price={p} />
          ))}
        </RowList>
        <Pagination {...prices} />
      </QueryState>
    </Page>
  )
}
