import { wrapCall } from "../transport/http"
import type { ListParams } from "../types/api.types"
import type { StockStatus } from "../types/catalogue.types"
import type { AddInventoryInput, AdjustInventoryInput, InventoryItem, InventorySummary, StockTransaction, UpdateInventoryInput } from "../types/inventory.types"

export interface InventoryFilters extends ListParams {
  status?: StockStatus
  categoryId?: string
}
export const InventoryEndpoints = {
  fetchAll: (params: InventoryFilters) => wrapCall<InventoryItem[]>("GET", "/inventory", params),
  summary: () => wrapCall<InventorySummary>("GET", "/inventory/summary"),
  fetchById: (id: string) => wrapCall<InventoryItem>("GET", `/inventory/${id}`),
  history: (id: string, params: ListParams) => wrapCall<StockTransaction[]>("GET", `/inventory/${id}/history`, params),
  add: (payload: AddInventoryInput) => wrapCall<InventoryItem>("POST", "/inventory", payload),
  update: (id: string, payload: UpdateInventoryInput) => wrapCall<InventoryItem>("PUT", `/inventory/${id}`, payload),
  adjust: (id: string, payload: AdjustInventoryInput) => wrapCall<InventoryItem>("POST", `/inventory/${id}/adjust`, payload),
  flag: (id: string, status: "running_low" | "finished") => wrapCall<InventoryItem>("POST", `/inventory/${id}/status`, { status }),
  remove: (id: string) => wrapCall("DELETE", `/inventory/${id}`),
}
