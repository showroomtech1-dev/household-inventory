import { idempotent, wrapCall } from "../transport/http"
import type { ListParams } from "../types/api.types"
import type { AddItemsResult, AddListItem, CompleteListInput, CompleteListResult, ListFields, ListStatus, PurchaseInput, ShoppingList, ShoppingListSummary, UpdateListItem } from "../types/list.types"

export const ListEndpoints = {
  fetchAll: (params: ListParams & { status: ListStatus }) => wrapCall<ShoppingListSummary[]>("GET", "/shopping-lists", params),
  fetchById: (id: string) => wrapCall<ShoppingList>("GET", `/shopping-lists/${id}`),
  create: (payload: ListFields) => wrapCall<{ id: string; name: string }>("POST", "/shopping-lists", payload),
  update: (id: string, payload: ListFields) => wrapCall("PATCH", `/shopping-lists/${id}`, payload),
  remove: (id: string) => wrapCall("DELETE", `/shopping-lists/${id}`),
  /** `current` is the newest active list, created when there is none. */
  addItems: (listId: string, items: AddListItem[]) => wrapCall<AddItemsResult>("POST", `/shopping-lists/${listId}/items`, { items }, idempotent()),
  updateItem: (listId: string, lineId: string, payload: UpdateListItem) => wrapCall("PATCH", `/shopping-lists/${listId}/items/${lineId}`, payload),
  removeItem: (listId: string, lineId: string) => wrapCall("DELETE", `/shopping-lists/${listId}/items/${lineId}`),
  /** Sends the whole purchase state, so it is safe to repeat. */
  purchase: (listId: string, lineId: string, payload: PurchaseInput) => wrapCall("PUT", `/shopping-lists/${listId}/items/${lineId}/purchase`, payload),
  complete: (listId: string, payload: CompleteListInput) => wrapCall<CompleteListResult>("POST", `/shopping-lists/${listId}/complete`, payload, idempotent()),
}
