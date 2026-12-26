import { MarketEndpoints } from "../endpoints/market.endpoints"
import type { MarketInput } from "../types/market.types"
import { AFFECTS } from "./queryKeys"
import { useApiMutation, useApiQuery, usePaginatedQuery } from "./useApi"

export const useMarkets = (search?: string) => usePaginatedQuery(["markets", { search }], (page) => MarketEndpoints.fetchAll({ search, page, limit: 24 }))
/** For dropdowns: a household knows few enough markets to load at once. */
export const useMarketOptions = () => useApiQuery(["markets", "options"], () => MarketEndpoints.fetchAll({ limit: 100 }), { staleTime: 60_000 })

export function useMarketActions() {
  const invalidate = AFFECTS.market
  return {
    create: useApiMutation((v: MarketInput) => MarketEndpoints.create(v), { success: "Market added", invalidate }),
    update: useApiMutation((v: MarketInput & { id: string }) => MarketEndpoints.update(v.id, { name: v.name, kind: v.kind, location: v.location, description: v.description }), { success: "Market updated", invalidate }),
    remove: useApiMutation(MarketEndpoints.remove, { success: "Market removed", invalidate }),
  }
}
