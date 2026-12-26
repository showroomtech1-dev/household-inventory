import { InsightEndpoints, PriceEndpoints, type PriceFilters } from "../endpoints/insight.endpoints"
import type { ReportFilters } from "../types/insight.types"
import { useApiQuery, usePaginatedQuery } from "./useApi"

export const useDashboard = () => useApiQuery(["dashboard"], InsightEndpoints.dashboard)
export const useSuggestions = (listId?: string) => useApiQuery(["suggestions", { listId }], () => InsightEndpoints.suggestions(listId))
export const useFrequentIngredients = () => useApiQuery(["suggestions", "ingredients"], InsightEndpoints.frequentIngredients, { staleTime: 5 * 60_000 })
export const useReport = (filters: ReportFilters, enabled = true) => useApiQuery(["reports", filters], () => InsightEndpoints.report(filters), { keepPrevious: true, enabled })
export const usePrices = (filters: Omit<PriceFilters, "page" | "limit">) => usePaginatedQuery(["prices", "list", filters], (page) => PriceEndpoints.fetchAll({ ...filters, page, limit: 24 }))
export const useItemPrices = (itemId: string) => useApiQuery(["prices", "item", itemId], () => PriceEndpoints.forItem(itemId), { enabled: Boolean(itemId) })
