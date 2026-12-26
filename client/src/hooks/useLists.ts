import { ListEndpoints } from "../endpoints/list.endpoints"
import type { AddItemsResult, AddListItem, CompleteListInput, ListFields, ListStatus, UpdateListItem } from "../types/list.types"
import { plural } from "../utils/labels"
import { AFFECTS } from "./queryKeys"
import { useApiMutation, useApiQuery, usePaginatedQuery } from "./useApi"

export const useLists = (status: ListStatus) => usePaginatedQuery(["lists", { status }], (page) => ListEndpoints.fetchAll({ status, page, limit: 20 }))
export const useList = (id: string) => useApiQuery(["list", id], () => ListEndpoints.fetchById(id), { enabled: Boolean(id) })

const describe = (r: AddItemsResult): string => {
  if (!r.added && !r.merged) return "Already on your list"
  if (!r.added) return `${plural(r.merged, "item")} on your list increased`
  return `${plural(r.added, "item")} added to your list${r.merged ? `, ${r.merged} increased` : ""}`
}

/** Adds to a list, or to the current one when no list is named. */
export function useAddToList(listId = "current") {
  const onListPage = listId !== "current"
  return useApiMutation((items: AddListItem[]) => ListEndpoints.addItems(listId, items), {
    success: (r) => ({ message: describe(r), action: onListPage ? undefined : { label: "View list", to: `/lists/${r.listId}` } }),
    invalidate: AFFECTS.list,
  })
}

export function useListActions() {
  const invalidate = AFFECTS.list
  return {
    create: useApiMutation((v: ListFields) => ListEndpoints.create(v), { success: "Shopping list created", invalidate }),
    update: useApiMutation((v: ListFields & { id: string }) => ListEndpoints.update(v.id, { name: v.name, marketId: v.marketId, plannedFor: v.plannedFor, notes: v.notes }), { success: "List updated", invalidate }),
    remove: useApiMutation(ListEndpoints.remove, { success: "Shopping list deleted", invalidate }),
  }
}

export function useListItemActions(listId: string) {
  const invalidate = AFFECTS.list
  return {
    update: useApiMutation((v: UpdateListItem & { id: string }) => ListEndpoints.updateItem(listId, v.id, { quantity: v.quantity, unit: v.unit, priority: v.priority, note: v.note }), { success: "Item updated", invalidate }),
    remove: useApiMutation((lineId: string) => ListEndpoints.removeItem(listId, lineId), { success: "Item removed", invalidate }),
  }
}

export function useCompleteList(listId: string) {
  return useApiMutation((v: CompleteListInput) => ListEndpoints.complete(listId, v), { success: "Shopping trip saved", invalidate: AFFECTS.trip })
}

/** Changing market while shopping saves quietly: the select already shows the choice. */
export function useListMarket(listId: string) {
  return useApiMutation((marketId: string | null) => ListEndpoints.update(listId, { marketId }), { invalidate: AFFECTS.list })
}
