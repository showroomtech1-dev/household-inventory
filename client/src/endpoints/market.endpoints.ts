import { wrapCall } from "../transport/http"
import type { ListParams } from "../types/api.types"
import type { Market, MarketInput } from "../types/market.types"

export const MarketEndpoints = {
  fetchAll: (params: ListParams) => wrapCall<Market[]>("GET", "/markets", params),
  create: (payload: MarketInput) => wrapCall<{ id: string }>("POST", "/markets", payload),
  update: (id: string, payload: MarketInput) => wrapCall("PATCH", `/markets/${id}`, payload),
  remove: (id: string) => wrapCall("DELETE", `/markets/${id}`),
}
