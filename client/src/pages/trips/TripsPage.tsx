import { Plus, ReceiptText } from "lucide-react"
import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { ButtonLink } from "../../components/shared/Button"
import { Input, SearchInput } from "../../components/shared/Field"
import { Page, PageHeader, RowList, Toolbar } from "../../components/shared/Layout"
import { Pagination } from "../../components/shared/Navigation"
import { MarketSelect } from "../../components/shared/Pickers"
import { EmptyState, QueryState } from "../../components/shared/States"
import { TripRow } from "../../components/trips/TripRow"
import { useDebounce } from "../../hooks/useDebounce"
import { useTrips } from "../../hooks/useTrips"

export default function TripsPage() {
  const [params, setParams] = useSearchParams()
  const marketId = params.get("market") ?? ""
  const [search, setSearch] = useState("")
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const debounced = useDebounce(search)
  const trips = useTrips({ search: debounced || undefined, marketId: marketId || undefined, from: from || undefined, to: to || undefined })
  const filtered = Boolean(debounced || marketId || from || to)
  const record = (
    <ButtonLink to="/history/new" icon={<Plus className="size-4.5" aria-hidden />} data-cy="record-trip">
      Record a trip
    </ButtonLink>
  )
  return (
    <Page>
      <PageHeader title="Shopping history" description="Every trip, as it was. Corrections are added beside the original, never over it." actions={record} />
      <Toolbar className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_14rem_10rem_10rem]">
        <SearchInput label="Search items or notes" value={search} onChange={setSearch} className="col-span-2 self-end lg:col-span-1" data-cy="trip-search" />
        <MarketSelect label="Market" placeholder="All markets" value={marketId} onChange={(id) => setParams(id ? { market: id } : {}, { replace: true })} className="col-span-2 lg:col-span-1" data-cy="trip-market-filter" />
        <Input label="From" type="date" clearable value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} data-cy="trip-from" />
        <Input label="To" type="date" clearable value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} data-cy="trip-to" />
      </Toolbar>
      <QueryState
        loading={trips.loading}
        error={trips.error}
        onRetry={trips.refresh}
        empty={!trips.items.length}
        emptyState={
          filtered ? (
            <EmptyState icon={<ReceiptText aria-hidden />} title="No trips match" message="Try a wider date range or another market." />
          ) : (
            <EmptyState icon={<ReceiptText aria-hidden />} title="No trips yet" message="Finish shopping with a list, or record something you bought earlier." action={record} />
          )
        }
      >
        <RowList aria-label="Shopping trips">
          {trips.items.map((t) => (
            <TripRow key={t.id} trip={t} />
          ))}
        </RowList>
        <Pagination {...trips} />
      </QueryState>
    </Page>
  )
}
