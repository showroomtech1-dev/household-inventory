import { InventoryEndpoints, type InventoryFilters } from "../endpoints/inventory.endpoints"
import type { AddInventoryInput, AdjustInventoryInput, UpdateInventoryInput } from "../types/inventory.types"
import { AFFECTS } from "./queryKeys"
import { useApiMutation, useApiQuery, usePaginatedQuery } from "./useApi"

export function useInventory(filters: InventoryFilters) {
  return usePaginatedQuery(["inventory", "list", filters], (page) => InventoryEndpoints.fetchAll({ ...filters, page, limit: filters.limit ?? 30 }))
}
export const useInventorySummary = () => useApiQuery(["inventory", "summary"], InventoryEndpoints.summary)
export const useInventoryItem = (id: string) => useApiQuery(["inventory", "item", id], () => InventoryEndpoints.fetchById(id), { enabled: Boolean(id) })
export const useInventoryHistory = (id: string) => usePaginatedQuery(["inventory", "history", id], (page) => InventoryEndpoints.history(id, { page, limit: 20 }))

export function useInventoryActions() {
  const invalidate = AFFECTS.stock
  return {
    add: useApiMutation((v: AddInventoryInput) => InventoryEndpoints.add(v), { success: (r) => `${r.name} added to household stock`, invalidate }),
    update: useApiMutation((v: { id: string; input: UpdateInventoryInput }) => InventoryEndpoints.update(v.id, v.input), { success: "Saved", invalidate }),
    adjust: useApiMutation((v: { id: string; input: AdjustInventoryInput }) => InventoryEndpoints.adjust(v.id, v.input), { success: "Stock updated", invalidate }),
    flag: useApiMutation((v: { id: string; status: "running_low" | "finished" }) => InventoryEndpoints.flag(v.id, v.status), {
      success: (r) => (r.status === "finished" ? `${r.name} marked as finished` : `${r.name} marked as almost finished`),
      invalidate,
    }),
    remove: useApiMutation(InventoryEndpoints.remove, { success: "Removed from household stock", invalidate }),
  }
}
