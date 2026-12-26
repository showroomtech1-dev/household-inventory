import { ListPlus, Package, Plus } from "lucide-react"
import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { AdjustDialog } from "../../components/inventory/AdjustDialog"
import { RemoveStockDialog } from "../../components/inventory/RemoveStockDialog"
import { StockForm } from "../../components/inventory/StockForm"
import { StockRow } from "../../components/inventory/StockRow"
import { Button } from "../../components/shared/Button"
import { SearchInput } from "../../components/shared/Field"
import { Jar } from "../../components/shared/Jar"
import { Page, PageHeader, RowList, Toolbar } from "../../components/shared/Layout"
import { FilterChips, Pagination } from "../../components/shared/Navigation"
import { CategorySelect } from "../../components/shared/Pickers"
import { EmptyState, QueryState } from "../../components/shared/States"
import { useDebounce } from "../../hooks/useDebounce"
import { useInventory, useInventorySummary } from "../../hooks/useInventory"
import { toListLine, useStockMenu } from "../../hooks/useStockMenu"
import type { StockStatus } from "../../types/catalogue.types"
import type { InventoryItem } from "../../types/inventory.types"
import { plural, STOCK_LABELS } from "../../utils/labels"

const STATUSES: StockStatus[] = ["in_stock", "running_low", "finished"]
type Dialog = { kind: "add" } | { kind: "edit" | "remove" | "adjust"; item: InventoryItem } | null

export default function InventoryPage() {
  const [params, setParams] = useSearchParams()
  const raw = params.get("status")
  const status = STATUSES.find((s) => s === raw)
  const [search, setSearch] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [dialog, setDialog] = useState<Dialog>(null)
  const debounced = useDebounce(search)
  const stock = useInventory({ status, categoryId: categoryId || undefined, search: debounced || undefined })
  const summary = useInventorySummary().data
  const { menu, add, manages } = useStockMenu({ edit: (item) => setDialog({ kind: "edit", item }), remove: (item) => setDialog({ kind: "remove", item }) })
  const close = () => setDialog(null)
  const of = (kind: "edit" | "remove" | "adjust") => (dialog?.kind === kind ? dialog.item : null)
  const filtered = Boolean(status || categoryId || debounced)
  const needed = stock.items.filter((i) => i.status !== "in_stock" && !i.onList)
  const counts: Record<StockStatus, number | undefined> = { in_stock: summary?.inStock, running_low: summary?.runningLow, finished: summary?.finished }
  const addButton = manages && (
    <Button onClick={() => setDialog({ kind: "add" })} icon={<Plus className="size-4.5" aria-hidden />} data-cy="add-stock">
      Add item
    </Button>
  )

  return (
    <Page>
      <PageHeader title="Household stock" description="What's at home now. It changes when you say so, or when you confirm that shopping reached home." actions={addButton} />
      <FilterChips
        label="Stock level"
        className="mb-4"
        value={status ?? "all"}
        onChange={(v) => setParams(v === "all" ? {} : { status: v }, { replace: true })}
        options={[
          { value: "all" as const, label: "All", count: summary?.total },
          ...STATUSES.map((s) => ({ value: s, label: STOCK_LABELS[s], count: counts[s], icon: <Jar status={s} className={s === status ? "size-4 text-current" : "size-4"} /> })),
        ]}
        data-cy="stock-status"
      />
      <Toolbar>
        <SearchInput label="Search household stock" value={search} onChange={setSearch} className="sm:flex-1" data-cy="stock-search" />
        <CategorySelect hideLabel placeholder="All categories" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="sm:w-56" data-cy="stock-category-filter" />
        {needed.length > 1 && (
          <Button variant="secondary" loading={(add.variables?.length ?? 0) > 1} onClick={() => add.run(needed.map(toListLine))} icon={<ListPlus className="size-4.5" aria-hidden />} data-cy="stock-add-all">
            Add {plural(needed.length, "low or finished item")} to list
          </Button>
        )}
      </Toolbar>
      <QueryState
        loading={stock.loading}
        error={stock.error}
        onRetry={stock.refresh}
        stale={stock.fetching && stock.items.length === 0}
        empty={!stock.items.length}
        emptyState={
          filtered ? (
            <EmptyState icon={<Package aria-hidden />} title="Nothing matches" message={status === "finished" && !search && !categoryId ? "Nothing has finished. Good news." : "Try another word, category or stock level."} />
          ) : (
            <EmptyState
              icon={<Package aria-hidden />}
              title="Nothing tracked yet"
              message={manages ? "Add what you keep at home, such as rice, oil or soap, and set the level where you'd want to buy more." : "An owner or manager can add what you keep at home."}
              action={addButton}
            />
          )
        }
      >
        <RowList aria-label="Household stock">
          {stock.items.map((i) => (
            <StockRow
              key={i.id}
              item={i}
              menu={menu(i)}
              adding={add.variables?.length === 1 && add.variables[0].itemId === i.itemId}
              onAdjust={manages ? (item) => setDialog({ kind: "adjust", item }) : undefined}
              onAddToList={(item) => add.run([toListLine(item)])}
            />
          ))}
        </RowList>
        <Pagination {...stock} />
      </QueryState>
      <StockForm open={dialog?.kind === "add" || dialog?.kind === "edit"} item={of("edit")} onClose={close} />
      <AdjustDialog item={of("adjust")} onClose={close} />
      <RemoveStockDialog item={of("remove")} onClose={close} />
    </Page>
  )
}
