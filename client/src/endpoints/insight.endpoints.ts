import { wrapCall } from "../transport/http"
import type { ListParams } from "../types/api.types"
import type { Dashboard, FrequentIngredient, Report, ReportFilters, Suggestions } from "../types/insight.types"
import type { ItemPrices, PriceSort, PriceSummary } from "../types/price.types"

export interface PriceFilters extends ListParams {
  categoryId?: string
  sort: PriceSort
}
export const PriceEndpoints = {
  fetchAll: (params: PriceFilters) => wrapCall<PriceSummary[]>("GET", "/prices", params),
  forItem: (itemId: string) => wrapCall<ItemPrices>("GET", `/prices/${itemId}`),
}
export const InsightEndpoints = {
  dashboard: () => wrapCall<Dashboard>("GET", "/dashboard"),
  suggestions: (listId?: string) => wrapCall<Suggestions>("GET", "/suggestions", { listId }),
  frequentIngredients: () => wrapCall<FrequentIngredient[]>("GET", "/suggestions/ingredients"),
  report: (filters: ReportFilters) => wrapCall<Report>("GET", "/reports", filters),
}
