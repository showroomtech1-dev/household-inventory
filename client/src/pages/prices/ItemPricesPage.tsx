import { ListPlus } from "lucide-react"
import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { PriceChart } from "../../components/charts/PriceChart"
import { Alert } from "../../components/shared/Alert"
import { Button } from "../../components/shared/Button"
import { Badge, Card, Details, PriceChangeText } from "../../components/shared/Display"
import { Page, PageHeader, RowList, Section } from "../../components/shared/Layout"
import { SegmentedControl } from "../../components/shared/Navigation"
import { EmptyState, ErrorState, Spinner } from "../../components/shared/States"
import { useAuth } from "../../contexts/AuthContext"
import { useItemPrices } from "../../hooks/useInsights"
import { useAddToList } from "../../hooks/useLists"
import type { PriceGroup, PricePoint } from "../../types/price.types"
import { formatDay } from "../../utils/formatDate"
import { plural } from "../../utils/labels"
import { compactMoney, formatMoney } from "../../utils/money"

function Markets({ group }: { group: PriceGroup }) {
  const { currency } = useAuth()
  if (group.markets.length < 2) return <EmptyState compact title="Only one market so far" message="Buy this somewhere else too, and you'll see which is cheaper." />
  const cheapest = Math.min(...group.markets.map((m) => m.latest))
  return (
    <RowList aria-label="Prices by market">
      {[...group.markets]
        .sort((a, b) => a.latest - b.latest)
        .map((m) => (
          <li key={m.marketId} className="flex items-center justify-between gap-3 px-4 py-3" data-cy="market-price">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                {m.marketName}
                {m.latest === cheapest && <Badge tone="success">Cheapest last time</Badge>}
              </p>
              <p className="text-xs text-fg-muted">
                {formatDay(m.latestOn)}, average {formatMoney(m.average, currency)} over {plural(m.records, "purchase")}
              </p>
            </div>
            <p className="shrink-0 text-right font-semibold tabular-nums">{formatMoney(m.latest, currency)}</p>
          </li>
        ))}
    </RowList>
  )
}

function Group({ group }: { group: PriceGroup }) {
  const { currency } = useAuth()
  const money = (n: number) => formatMoney(n, currency)
  const at = (p: PricePoint | null) =>
    p ? (
      <Link to={`/history/${p.tripId}`} className="hover:text-link hover:underline">
        {money(p.baseUnitPrice)}
        <span className="block text-xs font-normal text-fg-muted">
          {p.marketName}, {formatDay(p.purchasedOn)}
        </span>
      </Link>
    ) : (
      "Not enough purchases"
    )
  return (
    <div className="space-y-8">
      <Card>
        <p className="text-sm text-fg-muted">Last paid, for one {group.baseUnit}</p>
        <div className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="font-sans text-5xl font-bold tracking-tight">{money(group.latest.baseUnitPrice)}</p>
          <PriceChangeText change={group.change} currency={currency} />
        </div>
        <Details
          className="sm:grid-cols-4"
          items={[
            { label: "Time before", value: at(group.previous) },
            { label: "Lowest", value: at(group.lowest) },
            { label: "Highest", value: at(group.highest) },
            { label: "Average", value: `${money(group.average)} over ${plural(group.records, "purchase")}` },
          ]}
        />
      </Card>
      <Section title="Price over time">
        {group.points.length < 2 ? (
          <EmptyState compact title="Not enough purchases yet" message="One purchase is a price, not a trend. The chart starts with the second." />
        ) : (
          <Card>
            <PriceChart title={`Price for one ${group.baseUnit} over time`} points={group.points} average={group.average} format={money} axisFormat={(n) => compactMoney(n, currency)} />
          </Card>
        )}
      </Section>
      <Section title="By market" description="The last price at each, for the same unit.">
        <Markets group={group} />
      </Section>
    </div>
  )
}

export default function ItemPricesPage() {
  const { itemId = "" } = useParams()
  const { data, loading, error, refresh } = useItemPrices(itemId)
  const add = useAddToList()
  const [unit, setUnit] = useState<string | null>(null)
  if (loading) return <Spinner />
  if (!data)
    return (
      <Page narrow>
        <ErrorState message={error ?? "This item doesn't exist."} onRetry={refresh} />
      </Page>
    )
  const group = data.groups.find((g) => g.baseUnit === unit) ?? data.groups[0]
  return (
    <Page narrow>
      <PageHeader
        back={{ to: "/prices", label: "Price tracker" }}
        title={data.name}
        description={data.categoryName}
        actions={
          group && (
            <Button
              variant="secondary"
              loading={add.loading}
              onClick={() => add.run([{ itemId, quantity: group.latest.quantity, unit: group.latest.unit, source: "history" }])}
              icon={<ListPlus className="size-4.5" aria-hidden />}
              data-cy="price-add-to-list"
            >
              Add to list
            </Button>
          )
        }
      />
      {data.groups.length > 1 && (
        <div className="mb-5 space-y-3">
          <Alert>You've bought this in units that can't be compared, so each has its own prices.</Alert>
          <SegmentedControl label="Unit" value={group.baseUnit} onChange={setUnit} options={data.groups.map((g) => ({ value: g.baseUnit, label: `Per ${g.baseUnit}` }))} data-cy="price-unit" />
        </div>
      )}
      {group ? <Group key={group.baseUnit} group={group} /> : <EmptyState title="No prices yet" message="Enter what you paid next time you buy this, and it shows here." />}
    </Page>
  )
}
