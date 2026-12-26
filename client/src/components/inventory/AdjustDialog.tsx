import { Minus, Plus } from "lucide-react"
import { useState } from "react"
import type { InventoryItem } from "../../types/inventory.types"
import { formatQuantity } from "../../utils/units"
import { Modal } from "../shared/Modal"
import { SegmentedControl } from "../shared/Navigation"
import { AdjustForm } from "./StockForm"

export function AdjustDialog({ item, onClose }: { item: InventoryItem | null; onClose: () => void }) {
  const [mode, setMode] = useState<"add" | "use">("use")
  return (
    <Modal open={item !== null} onClose={onClose} title={item?.name ?? ""} description={item ? `${formatQuantity(item.quantity, item.unit)} at home now` : undefined} size="sm" data-cy="adjust-dialog">
      {item && (
        <div className="space-y-4">
          <SegmentedControl
            label="What happened?"
            value={mode}
            onChange={setMode}
            options={[
              { value: "use", label: "Used some", icon: <Minus className="size-4" aria-hidden /> },
              { value: "add", label: "Added some", icon: <Plus className="size-4" aria-hidden /> },
            ]}
            data-cy="adjust-mode"
          />
          <AdjustForm key={mode} item={item} mode={mode} onDone={onClose} />
        </div>
      )}
    </Modal>
  )
}
