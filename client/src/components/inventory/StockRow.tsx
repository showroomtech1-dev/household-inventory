import { ListPlus, PlusCircle } from "lucide-react"
import { memo } from "react"
import { Link } from "react-router-dom"
import type { InventoryItem } from "../../types/inventory.types"
import { relative } from "../../utils/formatDate"
import { STOCK_LABELS } from "../../utils/labels"
import { formatQuantity } from "../../utils/units"
import { Button, IconButton } from "../shared/Button"
import { Badge, StockBadge } from "../shared/Display"
import { Jar } from "../shared/Jar"
import { Menu, type MenuItem } from "../shared/Menu"

interface Props {
  item: InventoryItem
  menu: (MenuItem | false)[]
  adding: boolean
  /** Left out for someone who can't change amounts. */
  onAdjust?: (item: InventoryItem) => void
  onAddToList: (item: InventoryItem) => void
}
export const StockRow = memo(({ item, menu, adding, onAdjust, onAddToList }: Props) => {
  const needed = item.status !== "in_stock"
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 pr-2 pl-4" data-cy="stock-row">
      <Jar status={item.status} className="size-7" />
      <Link to={`/inventory/${item.id}`} className="group min-w-0 flex-1 basis-32" data-cy="stock-open">
        <span className="block font-semibold break-words text-fg group-hover:text-link">{item.name}</span>
        <span className="block text-xs text-fg-muted">
          {item.status === "finished" ? `Finished ${relative(item.statusSince)}` : `${formatQuantity(item.quantity, item.unit)} left`}
          {item.status !== "finished" && item.minQuantity !== null && `, low at ${formatQuantity(item.minQuantity, item.unit)}`}
        </span>
      </Link>
      <span className="max-sm:hidden">
        <StockBadge status={item.status} />
      </span>
      <span className="sr-only sm:hidden">{STOCK_LABELS[item.status]}</span>
      {/* On phones this drops under the name, so the icons stay in one column. */}
      {needed && (
        <span className="max-sm:order-1 max-sm:basis-full max-sm:pl-10">
          {item.onList ? (
            <Badge tone="info">On your list</Badge>
          ) : (
            <Button size="sm" variant="secondary" loading={adding} onClick={() => onAddToList(item)} icon={<ListPlus className="size-4" aria-hidden />} aria-label={`Add ${item.name} to the shopping list`} data-cy="stock-add-to-list">
              Add to list
            </Button>
          )}
        </span>
      )}
      <span className="flex">
        {onAdjust && (
          <IconButton label={`Add or use ${item.name}`} onClick={() => onAdjust(item)} data-cy="stock-adjust">
            <PlusCircle className="size-5" aria-hidden />
          </IconButton>
        )}
        {menu.some(Boolean) && <Menu label={`Options for ${item.name}`} items={menu} />}
      </span>
    </li>
  )
})
StockRow.displayName = "StockRow"
