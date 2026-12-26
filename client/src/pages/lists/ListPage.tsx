import { CheckCheck, ListPlus, Pencil, ShoppingBasket, Trash2, UtensilsCrossed } from "lucide-react"
import { useCallback, useMemo, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { PriceChangeList } from "../../components/insights/PriceChangeList"
import { SuggestionList } from "../../components/insights/SuggestionList"
import { AddItemForm } from "../../components/lists/AddItemForm"
import { CompleteListDialog } from "../../components/lists/CompleteListDialog"
import { EditItemDialog } from "../../components/lists/EditItemDialog"
import { ListForm } from "../../components/lists/ListForm"
import { ListItemRow } from "../../components/lists/ListItemRow"
import { PurchaseEditor } from "../../components/lists/PurchaseEditor"
import { QuickList } from "../../components/ai/QuickList"
import { Alert } from "../../components/shared/Alert"
import { Button, ButtonLink } from "../../components/shared/Button"
import { Card, ProgressBar } from "../../components/shared/Display"
import { Page, PageHeader, RowList, Section } from "../../components/shared/Layout"
import { Menu } from "../../components/shared/Menu"
import { ConfirmDialog, Modal } from "../../components/shared/Modal"
import { EmptyState, ErrorState, Spinner } from "../../components/shared/States"
import { useAuth } from "../../contexts/AuthContext"
import { useCan } from "../../hooks/useCan"
import { useSuggestions } from "../../hooks/useInsights"
import { useList, useListActions, useListItemActions } from "../../hooks/useLists"
import { usePurchases } from "../../hooks/usePurchases"
import type { ShoppingListItem } from "../../types/list.types"
import { relativeDay } from "../../utils/formatDate"
import { groupByCategory } from "../../utils/groupItems"
import { plural } from "../../utils/labels"
import { formatMoney } from "../../utils/money"

function Suggested({ listId }: { listId: string }) {
  const { data } = useSuggestions(listId)
  if (!data || (!data.items.length && !data.priceIncreases.length)) return null
  return (
    <aside className="min-w-0 space-y-7">
      {data.items.length > 0 && (
        <Section title="You may need to buy">
          <SuggestionList items={data.items} listId={listId} limit={5} />
        </Section>
      )}
      {data.priceIncreases.length > 0 && (
        <Section title="Going up in price">
          <PriceChangeList items={data.priceIncreases.slice(0, 4)} label="Going up in price" />
        </Section>
      )}
    </aside>
  )
}

type Dialog = { kind: "edit-list" | "delete" | "complete" } | { kind: "edit" | "price"; item: ShoppingListItem } | null

export default function ListPage() {
  const { id = "" } = useParams()
  const { currency, timeZone } = useAuth()
  const can = useCan()
  const manages = can("list.manage")
  const navigate = useNavigate()
  const query = useList(id)
  const { list, setPurchase, unsaved, pending } = usePurchases(id, query.data)
  const { remove } = useListActions()
  const { remove: removeItem } = useListItemActions(id)
  const { run: runRemove } = removeItem
  const [dialog, setDialog] = useState<Dialog>(null)
  const close = () => setDialog(null)

  const onTick = useCallback((item: ShoppingListItem, purchased: boolean) => setPurchase(item.id, { purchased }), [setPurchase])
  const onPrice = useCallback((item: ShoppingListItem) => setDialog({ kind: "price", item }), [])
  const onEdit = useCallback((item: ShoppingListItem) => setDialog({ kind: "edit", item }), [])
  const onRemove = useCallback((item: ShoppingListItem) => runRemove(item.id), [runRemove])
  const items = list?.items
  const groups = useMemo(() => groupByCategory((items ?? []).filter((i) => !i.purchasedAt)), [items])

  if (query.loading) return <Spinner label="Opening your list" />
  if (!list)
    return (
      <Page narrow>
        <ErrorState message={query.error ?? "This list was deleted."} onRetry={query.refresh} />
      </Page>
    )
  const active = list.status === "active"
  const bought = list.items.filter((i) => i.purchasedAt)
  const left = list.itemCount - list.purchasedCount
  const rowProps = { currency, readOnly: !active, editable: manages, onTick, onPrice, onEdit, onRemove }

  return (
    <Page>
      <PageHeader
        back={{ to: "/lists", label: "Shopping lists" }}
        title={list.name}
        description={
          <>
            {[list.plannedFor && relativeDay(list.plannedFor, timeZone), list.marketName].filter(Boolean).join(", ")}
            {list.notes && <span className="mt-1 block">{list.notes}</span>}
          </>
        }
        actions={
          <>
            {active && list.itemCount > 0 && (
              <ButtonLink to={`/lists/${id}/market`} icon={<ShoppingBasket className="size-4.5" aria-hidden />} data-cy="open-market-mode">
                Market Mode
              </ButtonLink>
            )}
            {!active && list.tripId && can("trip.read") && (
              <ButtonLink to={`/history/${list.tripId}`} variant="secondary" data-cy="open-trip">
                View shopping trip
              </ButtonLink>
            )}
            {active && list.purchasedCount > 0 && can("trip.manage") && (
              <Button variant="secondary" onClick={() => setDialog({ kind: "complete" })} icon={<CheckCheck className="size-4.5" aria-hidden />} data-cy="complete-list">
                Finish shopping
              </Button>
            )}
            {active && manages && (
              <span className="max-sm:!flex-none">
                <Menu
                  label="List options"
                  items={[
                    { label: "Edit list", icon: <Pencil aria-hidden />, onSelect: () => setDialog({ kind: "edit-list" }), "data-cy": "edit-list" },
                    { label: "Add from meals", icon: <UtensilsCrossed aria-hidden />, onSelect: () => void navigate("/meals"), "data-cy": "add-from-meals" },
                    { label: "Delete list", icon: <Trash2 aria-hidden />, onSelect: () => setDialog({ kind: "delete" }), destructive: true, "data-cy": "delete-list" },
                  ]}
                />
              </span>
            )}
          </>
        }
      />
      {unsaved > 0 && (
        <Alert tone="warning" className="mb-5">
          No connection. {plural(unsaved, "change")} kept on this device and saved when you're back online.
        </Alert>
      )}
      <div className="grid gap-x-6 gap-y-7 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-6">
          {active && (
            <div className="space-y-3">
              <AddItemForm listId={id} />
              <QuickList listId={id} />
            </div>
          )}
          {list.itemCount > 0 && (
            <Card className="py-4">
              <div className="mb-2.5 flex items-baseline justify-between gap-3 text-sm">
                <span className="font-semibold text-fg">
                  {list.purchasedCount} of {list.itemCount} bought
                </span>
                <span className="text-fg-muted">
                  Total <strong className="text-fg">{formatMoney(list.spent, currency)}</strong>
                </span>
              </div>
              <ProgressBar value={list.purchasedCount} max={list.itemCount} label="Items bought" />
            </Card>
          )}
          {list.itemCount === 0 && (
            <EmptyState
              icon={<ListPlus aria-hidden />}
              title="This list is empty"
              message={manages ? "Type the first item above, or add everything a meal needs." : "Type the first item above."}
              action={
                manages && (
                  <ButtonLink to="/meals" variant="secondary">
                    Choose meals
                  </ButtonLink>
                )
              }
            />
          )}
          {left > 0 && (
            <Section title={active ? `To buy (${left})` : `Not bought (${left})`}>
              <div className="space-y-4">
                {groups.map((g) => (
                  <div key={g.name}>
                    <h3 className="mb-1.5 px-1 text-sm font-medium text-fg-muted">{g.name}</h3>
                    <RowList aria-label={g.name}>
                      {g.items.map((i) => (
                        <ListItemRow key={i.id} item={i} {...rowProps} />
                      ))}
                    </RowList>
                  </div>
                ))}
              </div>
            </Section>
          )}
          {bought.length > 0 && (
            <Section title={`Bought (${bought.length})`}>
              <RowList aria-label="Bought">
                {bought.map((i) => (
                  <ListItemRow key={i.id} item={i} {...rowProps} />
                ))}
              </RowList>
            </Section>
          )}
        </div>
        {active && <Suggested listId={id} />}
      </div>

      <ListForm open={dialog?.kind === "edit-list"} list={list} onClose={close} />
      <EditItemDialog listId={id} item={dialog?.kind === "edit" ? dialog.item : null} onClose={close} />
      <Modal open={dialog?.kind === "price"} onClose={close} title={dialog?.kind === "price" ? dialog.item.name : ""} size="sm" data-cy="price-dialog">
        {dialog?.kind === "price" && (
          <PurchaseEditor
            item={dialog.item}
            focusPrice
            onSave={(input) => {
              setPurchase(dialog.item.id, input)
              close()
            }}
          />
        )}
      </Modal>
      <CompleteListDialog open={dialog?.kind === "complete"} list={list} pending={pending} onClose={close} />
      <ConfirmDialog
        open={dialog?.kind === "delete"}
        title="Delete this list?"
        message={`“${list.name}” and its ${plural(list.itemCount, "item")} will go. Your household stock and shopping history stay as they are.`}
        confirmLabel="Delete list"
        destructive
        loading={remove.loading}
        onCancel={close}
        onConfirm={() => remove.run(id, { onSuccess: () => void navigate("/lists", { replace: true }) })}
      />
    </Page>
  )
}
