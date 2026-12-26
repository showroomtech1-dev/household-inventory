import { useState } from "react"
import { useDebounce } from "../../hooks/useDebounce"
import { useInventory, useInventoryActions } from "../../hooks/useInventory"
import type { InventoryItem } from "../../types/inventory.types"
import { formatQuantity } from "../../utils/units"
import { Button } from "../shared/Button"
import { SearchInput } from "../shared/Field"
import { Jar } from "../shared/Jar"
import { Modal } from "../shared/Modal"
import { EmptyState, QueryState, RowSkeletons } from "../shared/States"

/** The quickest way to say something ran out, from anywhere. */
export function FinishItemDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="What has finished?" description="Its stock goes to zero and you can add it to your list." data-cy="finish-dialog">
      <Picker />
    </Modal>
  )
}
function Picker() {
  const [search, setSearch] = useState("")
  const debounced = useDebounce(search)
  const stock = useInventory({ search: debounced || undefined, limit: 30 })
  const { flag } = useInventoryActions()
  const left = stock.items.filter((i) => i.status !== "finished")
  const busy = (i: InventoryItem) => flag.variables?.id === i.id
  return (
    <div className="space-y-3">
      <SearchInput label="Find an item" value={search} onChange={setSearch} data-cy="finish-search" />
      <QueryState
        loading={stock.loading}
        error={stock.error}
        onRetry={stock.refresh}
        empty={!left.length}
        skeleton={<RowSkeletons count={4} />}
        emptyState={<EmptyState compact title={debounced ? "No match" : "Nothing to mark"} message={debounced ? `Nothing in stock matches “${debounced}”.` : "Items you track at home show here while there's some left."} />}
      >
        <ul className="divide-y divide-line">
          {left.map((i) => (
            <li key={i.id} className="flex items-center gap-3 py-2.5">
              <Jar status={i.status} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{i.name}</span>
                <span className="block text-xs text-fg-muted">{formatQuantity(i.quantity, i.unit)} left</span>
              </span>
              <Button size="sm" variant="secondary" loading={busy(i)} disabled={flag.loading} onClick={() => flag.run({ id: i.id, status: "finished" })} aria-label={`Mark ${i.name} as finished`} data-cy="finish-item">
                Finished
              </Button>
            </li>
          ))}
        </ul>
      </QueryState>
    </div>
  )
}
