import { useInventoryActions } from "../../hooks/useInventory"
import type { InventoryItem } from "../../types/inventory.types"
import { ConfirmDialog } from "../shared/Modal"

export function RemoveStockDialog({ item, onClose, onRemoved }: { item: InventoryItem | null; onClose: () => void; onRemoved?: () => void }) {
  const { remove } = useInventoryActions()
  return (
    <ConfirmDialog
      open={item !== null}
      title={`Stop tracking ${item?.name ?? "this item"}?`}
      message="It leaves your household stock. What you've bought and paid for it stays in your history."
      confirmLabel="Stop tracking"
      destructive
      loading={remove.loading}
      onCancel={onClose}
      onConfirm={() =>
        item &&
        remove.run(item.id, {
          onSuccess: () => {
            onClose()
            onRemoved?.()
          },
        })
      }
    />
  )
}
