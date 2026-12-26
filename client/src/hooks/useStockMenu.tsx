import { ClipboardList, Pencil, Trash2 } from "lucide-react"
import type { MenuItem } from "../components/shared/Menu"
import { Jar } from "../components/shared/Jar"
import type { InventoryItem } from "../types/inventory.types"
import type { AddListItem } from "../types/list.types"
import { useCan } from "./useCan"
import { useInventoryActions } from "./useInventory"
import { useAddToList } from "./useLists"

/** What was bought last time is the best guess at how much to buy again. */
export const toListLine = (i: InventoryItem): AddListItem => ({ itemId: i.itemId, quantity: i.lastPurchase?.quantity ?? 1, unit: i.lastPurchase?.unit ?? i.unit, source: "inventory" })

/** The things that can be done to one stocked item, shared by its row and its page. */
export function useStockMenu(on: { edit: (i: InventoryItem) => void; remove: (i: InventoryItem) => void }) {
  const { flag } = useInventoryActions()
  const add = useAddToList()
  const manages = useCan()("inventory.manage")
  const menu = (item: InventoryItem): (MenuItem | false)[] => [
    !item.onList && { label: "Add to shopping list", icon: <ClipboardList aria-hidden />, onSelect: () => add.run([toListLine(item)]), "data-cy": "stock-to-list" },
    item.status === "in_stock" && { label: "Almost finished", icon: <Jar status="running_low" />, onSelect: () => flag.run({ id: item.id, status: "running_low" }), "data-cy": "stock-low" },
    item.status !== "finished" && { label: "Finished", icon: <Jar status="finished" />, onSelect: () => flag.run({ id: item.id, status: "finished" }), "data-cy": "stock-finished" },
    manages && { label: "Edit", icon: <Pencil aria-hidden />, onSelect: () => on.edit(item), "data-cy": "stock-edit" },
    manages && { label: "Stop tracking", icon: <Trash2 aria-hidden />, onSelect: () => on.remove(item), destructive: true, "data-cy": "stock-remove" },
  ]
  return { menu, add, flag, manages }
}
