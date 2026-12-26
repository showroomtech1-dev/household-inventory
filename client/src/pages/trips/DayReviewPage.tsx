import { ShoppingBasket } from "lucide-react"
import { Fragment } from "react"
import { Link, useParams } from "react-router-dom"
import { ButtonLink } from "../../components/shared/Button"
import { Card, ProgressBar } from "../../components/shared/Display"
import { Page, PageHeader, RowList, Section } from "../../components/shared/Layout"
import { EmptyState, ErrorState, Spinner } from "../../components/shared/States"
import { ReviewRow } from "../../components/trips/ReviewRow"
import { useAuth } from "../../contexts/AuthContext"
import { useDayReview } from "../../hooks/useTrips"
import type { DayReview } from "../../types/trip.types"
import { formatDay } from "../../utils/formatDate"
import { plural } from "../../utils/labels"
import { formatMoney } from "../../utils/money"

/** Says nothing when there is nothing fair to compare with. */
function comparison({ againstLastTime: { items, difference } }: DayReview, currency: string): string {
  if (!items) return "None of these has an earlier price to compare with yet."
  const which = items === 1 ? "the 1 item you've priced before" : `the ${items} items you've priced before`
  if (difference === 0) return `The same as last time's prices, on ${which}.`
  return `${formatMoney(Math.abs(difference), currency)} ${difference > 0 ? "more" : "less"} than at last time's prices, on ${which}.`
}

function Summary({ day, currency }: { day: DayReview; currency: string }) {
  const unpriced = day.items.filter((i) => i.totalPrice === null).length
  const services = Math.round((day.total - day.items.reduce((sum, i) => sum + (i.totalPrice ?? 0), 0)) * 100) / 100
  return (
    <Card data-cy="day-summary">
      <p className="font-display text-3xl font-semibold">
        {formatMoney(day.total, currency)} <span className="font-sans text-sm font-normal text-fg-muted">spent</span>
      </p>
      <p className="mt-1 text-sm text-fg-muted">
        {plural(day.items.length, "item")}
        {unpriced > 0 && `, ${unpriced} without a price`}
        {services > 0 && `, with ${formatMoney(services, currency)} for grinding and services`}
      </p>
      <p className="mt-3 text-sm text-fg">{comparison(day, currency)}</p>
      <p className="mt-3 text-sm text-fg-muted">
        From{" "}
        {day.trips.map((t, i) => (
          <Fragment key={t.id}>
            {i > 0 && ", "}
            <Link to={`/history/${t.id}`} className="font-semibold text-link hover:underline" data-cy="day-trip">
              {t.marketName}
            </Link>
          </Fragment>
        ))}
      </p>
    </Card>
  )
}

/** Everything bought on one day, across every trip, with room to say how each item turned out. */
export default function DayReviewPage() {
  const { date = "" } = useParams()
  const { currency } = useAuth()
  const { data: day, loading, error, refresh } = useDayReview(date)
  if (loading) return <Spinner />
  const rated = day?.items.filter((i) => i.review).length ?? 0
  return (
    <Page>
      <PageHeader back={{ to: "/history", label: "Shopping history" }} title="Shopping review" description={day && formatDay(day.date, "EEEE d MMMM yyyy")} />
      {!day ? (
        <ErrorState message={error ?? "This day couldn't be opened."} onRetry={refresh} />
      ) : !day.items.length ? (
        <EmptyState icon={<ShoppingBasket aria-hidden />} title="Nothing bought this day" message="Once a trip is saved for this date, its items show here." action={<ButtonLink to="/history">Shopping history</ButtonLink>} />
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="xl:order-last">
            <Summary day={day} currency={currency} />
          </div>
          <Section title="How was it?" description="Tap to rate. It saves by itself, and shows on your list the next time you buy the item." action={<span className="text-sm text-fg-muted">{`${rated} of ${day.items.length} rated`}</span>}>
            <ProgressBar value={rated} max={day.items.length} label="Items rated" className="mb-4" />
            <RowList aria-label="Items bought" className="md:grid md:grid-cols-2 md:gap-px md:divide-y-0 md:bg-line md:*:last:odd:col-span-full">
              {day.items.map((i) => (
                <ReviewRow key={i.id} date={date} item={i} currency={currency} showMarket={day.trips.length > 1} />
              ))}
            </RowList>
          </Section>
        </div>
      )}
    </Page>
  )
}
