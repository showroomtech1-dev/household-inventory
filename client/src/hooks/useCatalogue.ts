import { CatalogueEndpoints } from "../endpoints/catalogue.endpoints"
import { AFFECTS } from "./queryKeys"
import { useApiMutation, useApiQuery } from "./useApi"

/** Known items matching what is being typed. */
export function useItemSearch(search: string, enabled: boolean) {
  return useApiQuery(["items", { search }], () => CatalogueEndpoints.items({ search: search || undefined, limit: 8 }), { enabled, keepPrevious: true })
}
export const useCategories = () => useApiQuery(["categories"], CatalogueEndpoints.categories, { staleTime: 5 * 60_000 })

export function useCategoryActions() {
  const invalidate = AFFECTS.category
  return {
    create: useApiMutation(CatalogueEndpoints.createCategory, { success: "Category added", invalidate }),
    rename: useApiMutation((v: { id: string; name: string }) => CatalogueEndpoints.renameCategory(v.id, v.name), { success: "Category renamed", invalidate }),
    remove: useApiMutation(CatalogueEndpoints.removeCategory, { success: "Category removed", invalidate }),
  }
}
