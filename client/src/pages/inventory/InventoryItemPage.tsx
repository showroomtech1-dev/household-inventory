import { ListPlus, PackagePlus, Tag } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { AdjustDialog } from "../../components/inventory/AdjustDialog"
import { RemoveStockDialog } from "../../components/inventory/RemoveStockDialog"
import { StockForm } from "../../components/inventory/StockForm"
import { Button, ButtonLink } from "../../components/shared/Button"
import { Badge, Card, Details, StockBadge } from "../../components/shared/Display"
import { Page, PageHeader, RowList, Section } from "../../components/shared/Layout"
import { Menu } from "../../components/shared/Menu"
import { Pagination } from "../../components/shared/Navigation"
import { EmptyState, ErrorState, QueryState, Spinner } from "../../components/shared/States"
import { useAuth } from "../../contexts/AuthContext"
import { useCan } from "../../hooks/useCan"
import { useInventoryHistory, useInventoryItem } from "../../hooks/useInventory"
import { toListLine, useStockMenu } from "../../hooks/useStockMenu"
import type { StockTransaction } from "../../types/inventory.types"
import { formatDate, formatDateTime, formatDay } from "../../utils/formatDate"
import { EVENT_LABELS } from "../../utils/labels"
import { formatMoney } from "../../utils/money"
import { formatAmount, formatQuantity } from "../../utils/units"

function HistoryRow({ entry }: { entry: StockTransaction }) {
  const { timeZone } = useAuth()
  const can = useCan()
  const change = entry.quantityChange
  return (
    <li className="flex items-start justify-between gap-4 px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-fg">
          {EVENT_LABELS[entry.kind]}
          {entry.marketName && <span className="font-normal text-fg-muted"> from {entry.marketName}</span>}
        </p>
        {entry.note && <p className="text-sm break-words text-fg-muted">{entry.note}</p>}
        <p className="text-xs text-fg-subtle">
          {formatDateTime(entry.createdAt, timeZone)}
          {entry.tripId && can("trip.read") && (
            <>
              {" · "}
              <Link to={`/history/${entry.tripId}`} className="text-link hover:underline">
                See the trip
              </Link>
            </>
          )}
        </p>
      </div>
      <div className="shrink-0 text-right text-sm tabular-nums">
        <p className="font-semibold text-fg">{change === 0 ? "No change" : `${change > 0 ? "+" : "−"}${formatAmount(Math.abs(change))}`}</p>
        <p className="text-xs text-fg-muted">{formatQuantity(entry.quantityAfter, entry.unit)} left</p>
      </div>
    </li>
  )
}

export default function InventoryItemPage() {
  const { id = "" } = useParams()
  const { currency, timeZone } = useAuth()
  const navigate = useNavigate()
  const { data: item, loading, error, refresh } = useInventoryItem(id)
  const history = useInventoryHistory(id)
  const [dialog, setDialog] = useState<"edit" | "remove" | "adjust" | null>(null)
  const can = useCan()
  const { menu, add, manages } = useStockMenu({ edit: () => setDialog("edit"), remove: () => setDialog("remove") })
  const close = () => setDialog(null)

  if (loading) return <Spinner />
  if (!item)
    return (
      <Page narrow>
        <ErrorState message={error ?? "This item is no longer tracked."} onRetry={refresh} />
      </Page>
    )
  const last = item.lastPurchase
  return (
    <Page narrow>
      <PageHeader
        back={{ to: "/inventory", label: "Household stock" }}
        title={item.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StockBadge status={item.status} />
            {item.onList && <Badge tone="info">On your list</Badge>}
            {item.categoryName}
          </span>
        }
        actions={
          <>
            {manages && (
              <Button variant="secondary" onClick={() => setDialog("adjust")} icon={<PackagePlus className="size-4.5" aria-hidden />} data-cy="item-adjust">
                Add or use
              </Button>
            )}
            {!item.onList && (
              <Button loading={add.loading} onClick={() => add.run([toListLine(item)])} icon={<ListPlus className="size-4.5" aria-hidden />} data-cy="item-add-to-list">
                Add to list
              </Button>
            )}
            {menu(item).some(Boolean) && (
              <span className="max-sm:!flex-none">
                <Menu label="Item options" items={menu(item)} />
              </span>
            )}
          </>
        }
      />
      <Card>
        <p className="text-sm text-fg-muted">At home now</p>
        <p className="mb-5 font-display text-4xl font-semibold">{formatQuantity(item.quantity, item.unit)}</p>
        <Details
          className="sm:grid-cols-3"
          items={[
            { label: "Low at", value: item.minQuantity === null ? "Not set" : formatQuantity(item.minQuantity, item.unit) },
            { label: "Last restocked", value: item.lastRestockedAt ? formatDate(item.lastRestockedAt, timeZone) : "Not yet" },
            { label: "Last bought", value: last ? `${formatQuantity(last.quantity, last.unit)}${last.totalPrice === null ? "" : ` for ${formatMoney(last.totalPrice, currency)}`}` : "No purchases yet" },
            ...(last ? [{ label: "Where and when", value: `${last.marketName}, ${formatDay(last.purchasedOn)}` }] : []),
            ...(item.note ? [{ label: "Note", value: item.note }] : []),
          ]}
        />
        {last?.totalPrice != null && can("price.read") && (
          <ButtonLink to={`/prices/${item.itemId}`} variant="secondary" size="sm" className="mt-5" icon={<Tag className="size-4" aria-hidden />} data-cy="item-prices">
            Price history
          </ButtonLink>
        )}
      </Card>
      <Section title="What's happened" className="mt-8">
        <QueryState
          loading={history.loading}
          error={history.error}
          onRetry={history.refresh}
          empty={!history.items.length}
          emptyState={<EmptyState compact title="Nothing recorded yet" message="Every change to this item's stock shows here." />}
        >
          <RowList>
            {history.items.map((h) => (
              <HistoryRow key={h.id} entry={h} />
            ))}
          </RowList>
          <Pagination {...history} />
        </QueryState>
      </Section>
      <StockForm open={dialog === "edit"} item={item} onClose={close} />
      <AdjustDialog item={dialog === "adjust" ? item : null} onClose={close} />
      <RemoveStockDialog item={dialog === "remove" ? item : null} onClose={close} onRemoved={() => void navigate("/inventory", { replace: true })} />
    </Page>
  )
}
