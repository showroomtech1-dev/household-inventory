import { ChartColumn } from "lucide-react"
import { useState, type ReactNode } from "react"
import { BarList, type BarRow } from "../components/charts/BarList"
import { ColumnChart } from "../components/charts/ColumnChart"
import { PriceChangeList } from "../components/insights/PriceChangeList"
import { presetRange, ReportFilterBar, type Preset } from "../components/insights/ReportFilterBar"
import { Card, StatCard } from "../components/shared/Display"
import { Page, PageHeader, Section } from "../components/shared/Layout"
import { EmptyState, QueryState, Skeleton } from "../components/shared/States"
import { useAuth } from "../contexts/AuthContext"
import { useReport } from "../hooks/useInsights"
import type { Report, ReportFilters } from "../types/insight.types"
import { formatMonth } from "../utils/formatDate"
import { plural } from "../utils/labels"
import { compactMoney, formatMoney } from "../utils/money"

const TOP = 8
function Ranked({ title, description, rows, empty }: { title: string; description?: string; rows: BarRow[]; empty: string }) {
  return (
    <Section title={title} description={description}>
      <Card>{rows.length ? <BarList label={title} rows={rows.slice(0, TOP)} /> : <p className="py-4 text-center text-sm text-fg-muted">{empty}</p>}</Card>
    </Section>
  )
}

function Results({ report: r }: { report: Report }) {
  const { currency } = useAuth()
  const money = (n: number) => formatMoney(n, currency)
  const stats: { label: string; value: ReactNode; detail?: string }[] = [
    { label: "Spent", value: money(r.totals.spent), detail: r.totals.unpriced ? `${plural(r.totals.unpriced, "item")} had no price` : undefined },
    { label: "Shopping trips", value: r.totals.trips },
    { label: "Average per trip", value: r.totals.trips ? money(r.totals.averagePerTrip) : "No trips" },
    { label: "Items bought", value: r.totals.items },
  ]
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>
      {r.monthly.length > 1 && (
        <Section title="Spending by month">
          <Card>
            <ColumnChart
              title="Spending by month"
              headings={["Month", "Spent"]}
              height={230}
              format={money}
              axisFormat={(n) => compactMoney(n, currency)}
              data={r.monthly.map((m) => ({ key: m.month, label: formatMonth(m.month), name: formatMonth(m.month, "MMMM yyyy"), value: m.spent, detail: plural(m.trips, "trip") }))}
            />
          </Card>
        </Section>
      )}
      <div className="grid items-start gap-x-6 gap-y-8 lg:grid-cols-2">
        <Ranked title="Where the money went" rows={r.byCategory.map((c) => ({ key: c.name, label: c.name, value: c.spent, text: money(c.spent) }))} empty="No prices were entered in this period." />
        <Ranked title="Bought most often" rows={r.frequentItems.map((i) => ({ key: i.itemId, label: i.name, value: i.times, text: plural(i.times, "time"), to: `/prices/${i.itemId}` }))} empty="Nothing was bought in this period." />
        <Ranked
          title="Cost the most"
          description="Everything spent on each item."
          rows={r.expensiveItems.map((i) => ({ key: i.itemId, label: i.name, value: i.spent, text: money(i.spent), detail: plural(i.times, "purchase"), to: `/prices/${i.itemId}` }))}
          empty="No prices were entered in this period."
        />
        <Ranked
          title="Markets visited most"
          rows={r.markets.map((m) => ({ key: m.marketId, label: m.name, value: m.trips, text: plural(m.trips, "trip"), detail: money(m.spent), to: `/history?market=${m.marketId}` }))}
          empty="No trips in this period."
        />
        <Section title="Biggest price rises">
          {r.priceIncreases.length ? <PriceChangeList items={r.priceIncreases.slice(0, TOP)} label="Biggest price rises" /> : <EmptyState compact title="No rises" message="No item bought in this period cost more than the time before." />}
        </Section>
        <Ranked title="Ran out most often" rows={r.finishedItems.map((i) => ({ key: i.itemId, label: i.name, value: i.times, text: plural(i.times, "time") }))} empty="Nothing finished in this period." />
      </div>
    </div>
  )
}

export default function ReportsPage() {
  const { timeZone } = useAuth()
  const [preset, setPreset] = useState<Preset>("6-months")
  const [filters, setFilters] = useState<ReportFilters>(() => presetRange("6-months", timeZone))
  const { data, loading, fetching, error, refresh } = useReport(filters)
  const choose = (p: Preset) => {
    setPreset(p)
    if (p !== "custom") setFilters((f) => ({ ...f, ...presetRange(p, timeZone) }))
  }
  const nothing = data && data.totals.items === 0 && data.finishedItems.length === 0
  return (
    <Page>
      <PageHeader title="Reports" description="Worked out from the trips and stock you've recorded." />
      <ReportFilterBar preset={preset} filters={filters} onPreset={choose} onChange={setFilters} />
      <QueryState
        loading={loading}
        error={error}
        onRetry={refresh}
        stale={fetching}
        empty={Boolean(nothing)}
        skeleton={
          <div role="status" aria-label="Loading" className="space-y-6">
            <Skeleton className="h-24" />
            <Skeleton className="h-72" />
          </div>
        }
        emptyState={<EmptyState icon={<ChartColumn aria-hidden />} title="Nothing recorded for this" message="No shopping matches these dates, market and category. Try a wider range." />}
      >
        {data && <Results report={data} />}
      </QueryState>
    </Page>
  )
}
