import { BellPlus, CookingPot, Sparkles, Tag, ThumbsUp } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { ColumnChart } from "../components/charts/ColumnChart"
import { FoodRow } from "../components/food/FoodRow"
import { CurrentList } from "../components/insights/CurrentList"
import { PriceChangeList } from "../components/insights/PriceChangeList"
import { QuickActions } from "../components/insights/QuickActions"
import { StockShelf } from "../components/insights/StockShelf"
import { SuggestionList } from "../components/insights/SuggestionList"
import { WelcomePanel } from "../components/insights/WelcomePanel"
import { ListForm } from "../components/lists/ListForm"
import { ReminderForm } from "../components/notifications/ReminderForm"
import { Button, ButtonLink } from "../components/shared/Button"
import { Card } from "../components/shared/Display"
import { Page, PageHeader, RowList, Section } from "../components/shared/Layout"
import { EmptyState, QueryState, RowSkeletons, Skeleton } from "../components/shared/States"
import { TripRow } from "../components/trips/TripRow"
import { useAuth } from "../contexts/AuthContext"
import { useCan } from "../hooks/useCan"
import { useDashboard, useSuggestions } from "../hooks/useInsights"
import type { CookedFood } from "../types/food.types"
import type { Spending as SpendingData } from "../types/insight.types"
import type { Reminder } from "../types/notification.types"
import type { TripListItem } from "../types/trip.types"
import { daysAgo, formatDateTime, formatMonth, todayIn } from "../utils/formatDate"
import { plural, REPEAT_LABELS } from "../utils/labels"
import { compactMoney, formatMoney } from "../utils/money"

const seeAll = (to: string, label = "See all") => (
  <Link to={to} className="text-sm font-semibold text-link hover:underline">
    {label}
  </Link>
)

function Suggested({ firstUse }: { firstUse: boolean }) {
  const { data, loading, error, refresh } = useSuggestions()
  if (firstUse) return null
  return (
    <Section title="You may need to buy" description="Worked out from your own stock and shopping trips.">
      <QueryState
        loading={loading}
        error={error}
        onRetry={refresh}
        empty={!data?.items.length}
        skeleton={<RowSkeletons count={3} />}
        emptyState={
          <EmptyState
            compact
            icon={<Sparkles aria-hidden />}
            title="Nothing to suggest"
            message={(data?.tripCount ?? 0) < 3 ? "Suggestions sharpen once you've recorded about three shopping trips." : "Nothing is low, finished or due for its usual restock."}
          />
        }
      >
        <SuggestionList items={data?.items ?? []} />
      </QueryState>
    </Section>
  )
}

function Spending({ data }: { data: SpendingData }) {
  const { currency, timeZone } = useAuth()
  const money = (n: number) => formatMoney(n, currency)
  const gap = data.thisMonth - data.lastMonth
  const month = formatMonth(todayIn(timeZone), "MMMM")
  return (
    <Section title={`Spent in ${month}`} action={seeAll("/reports", "Reports")}>
      <Card>
        <p className="font-sans text-5xl font-bold tracking-tight text-fg">{money(data.thisMonth)}</p>
        <p className="mt-1.5 mb-4 text-sm text-fg-muted">
          {data.lastMonth === 0 ? "Nothing was recorded last month." : gap === 0 ? "The same as all of last month." : `${money(Math.abs(gap))} ${gap > 0 ? "more" : "less"} than all of last month.`}
        </p>
        <ColumnChart
          title="Spending by month"
          headings={["Month", "Spent"]}
          format={money}
          axisFormat={(n) => compactMoney(n, currency)}
          data={data.monthly.map((m) => ({ key: m.month, label: formatMonth(m.month), name: formatMonth(m.month, "MMMM yyyy"), value: m.spent, detail: plural(m.trips, "trip") }))}
        />
      </Card>
    </Section>
  )
}

function Reminders({ items, onAdd }: { items: Reminder[]; onAdd: () => void }) {
  const { timeZone } = useAuth()
  return (
    <Section title="Upcoming reminders" action={items.length ? seeAll("/notifications?tab=reminders") : undefined}>
      {items.length ? (
        <RowList>
          {items.map((r) => (
            <li key={r.id} className="px-4 py-3">
              <p className="text-sm font-semibold text-fg">{r.title}</p>
              <p className="text-xs text-fg-muted">
                {formatDateTime(r.remindAt, timeZone)}
                {r.repeat !== "none" && `, ${REPEAT_LABELS[r.repeat].toLowerCase()}`}
              </p>
            </li>
          ))}
        </RowList>
      ) : (
        <EmptyState
          compact
          title="No reminders set"
          message="Get a nudge before market day."
          action={
            <Button size="sm" variant="secondary" onClick={onAdd} icon={<BellPlus className="size-4" aria-hidden />} data-cy="dashboard-add-reminder">
              Set a reminder
            </Button>
          }
        />
      )}
    </Section>
  )
}

function Cooked({ items }: { items: CookedFood[] }) {
  const cook = (
    <ButtonLink to="/meals/cooked/new" size="sm" variant="secondary" icon={<CookingPot className="size-4" aria-hidden />} data-cy="dashboard-cook">
      I cooked something
    </ButtonLink>
  )
  return (
    <Section title="Cooked food" action={seeAll("/meals/cooked")}>
      {items.length ? (
        <>
          <RowList aria-label="Cooked food">
            {items.map((f) => (
              <FoodRow key={f.id} food={f} />
            ))}
          </RowList>
          <div className="mt-3">{cook}</div>
        </>
      ) : (
        <EmptyState compact icon={<CookingPot aria-hidden />} title="Nothing in the pot" message="Record what you cook to see what's left and know when it finishes." action={cook} />
      )}
    </Section>
  )
}

/** Asks for a review while the shopping is still fresh, and stops once everything is rated. */
function LastTrip({ trip }: { trip: TripListItem }) {
  const { timeZone } = useAuth()
  return (
    <>
      <RowList>
        <TripRow trip={trip} />
      </RowList>
      {trip.reviewedCount < trip.itemCount && daysAgo(trip.shoppedOn, timeZone) <= 7 && (
        <ButtonLink to={`/history/day/${trip.shoppedOn}`} variant="secondary" className="mt-3 w-full" icon={<ThumbsUp className="size-4" aria-hidden />} data-cy="dashboard-review">
          Review what you bought
        </ButtonLink>
      )}
    </>
  )
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="grid gap-6 lg:grid-cols-3">
      <Skeleton className="h-56 rounded-3xl lg:col-span-2" />
      <Skeleton className="h-56 rounded-2xl" />
      <Skeleton className="h-28 rounded-2xl lg:col-span-3" />
      <Skeleton className="h-72 rounded-2xl lg:col-span-2" />
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  )
}

export default function DashboardPage() {
  const { me, timeZone } = useAuth()
  const { data, loading, error, refresh } = useDashboard()
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<"list" | "reminder" | null>(null)
  const close = () => setDialog(null)
  const hour = Number(new Intl.DateTimeFormat("en", { hour: "numeric", hourCycle: "h23", timeZone }).format(new Date()))
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"
  const manages = useCan()("list.manage")
  const spending = data?.spending
  // Setting a household up is for those who run it.
  const firstUse = Boolean(manages && data && data.stock.total === 0 && !data.currentList && !spending?.lastTrip && !data.cookedFood.length)

  return (
    <Page>
      <PageHeader title={`${greeting}, ${me!.fullName.split(" ")[0]}`} description={me!.household.name} />
      <QueryState loading={loading} error={error} onRetry={refresh} skeleton={<DashboardSkeleton />}>
        {data && (
          <div className="grid gap-x-6 gap-y-7 lg:grid-cols-3">
            {firstUse && <WelcomePanel onCreateList={() => setDialog("list")} />}
            {!firstUse && (
              <>
                <div className="min-w-0 lg:col-span-2">
                  <CurrentList list={data.currentList} pending={data.pendingListItems} onCreate={manages ? () => setDialog("list") : undefined} />
                </div>
                <Section title="At home" action={seeAll("/inventory", plural(data.stock.total, "item"))}>
                  <StockShelf stock={data.stock} />
                </Section>
              </>
            )}
            <div className="min-w-0 lg:col-span-3">
              <QuickActions onCreateList={() => setDialog("list")} />
            </div>
            {!firstUse && (
              <>
                <div className="min-w-0 space-y-7 lg:col-span-2">
                  <Cooked items={data.cookedFood} />
                  <Suggested firstUse={firstUse} />
                  {spending && <Spending data={spending} />}
                </div>
                <div className="min-w-0 space-y-7">
                  <Reminders items={data.reminders} onAdd={() => setDialog("reminder")} />
                  {spending && (
                    <>
                      <Section title="Last shopping trip" action={spending.lastTrip ? seeAll("/history") : undefined}>
                        {spending.lastTrip ? <LastTrip trip={spending.lastTrip} /> : <EmptyState compact title="No trips recorded" message="Finish a list or record a past trip, and it shows here." />}
                      </Section>
                      <Section title="Recent price changes" action={spending.priceChanges.length ? seeAll("/prices") : undefined}>
                        {spending.priceChanges.length ? (
                          <PriceChangeList items={spending.priceChanges} />
                        ) : (
                          <EmptyState compact icon={<Tag aria-hidden />} title="No changes yet" message="Buy the same item twice, with its price, and the change shows here." />
                        )}
                      </Section>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </QueryState>
      <ListForm open={dialog === "list"} onClose={close} onSaved={(id) => void navigate(`/lists/${id}`)} />
      <ReminderForm open={dialog === "reminder"} onClose={close} />
    </Page>
  )
}
