import { AiCreditEndpoints } from "../endpoints/ai.endpoints"
import { plural } from "../utils/labels"
import { AFFECTS } from "./queryKeys"
import { useApiMutation, useApiQuery, usePaginatedQuery } from "./useApi"

export const useCreditHistory = () => usePaginatedQuery(["ai", "credits", "history"], (page) => AiCreditEndpoints.history({ page, limit: 10 }))
export const useCreditSummary = (enabled = true) => useApiQuery(["ai", "credits", "summary"], AiCreditEndpoints.summary, { enabled })
export const useCreditAccounts = (search: string) => usePaginatedQuery(["ai", "credits", "accounts", search], (page) => AiCreditEndpoints.accounts({ page, limit: 10, search: search || undefined }))
export const useAiUsageReport = (days: number) => useApiQuery(["ai", "usage", days], () => AiCreditEndpoints.usage(days), { keepPrevious: true })

export function useCreditActions() {
  const invalidate = AFFECTS.ai
  return {
    countHistory: useApiMutation(() => AiCreditEndpoints.clearHistory(true)),
    clearHistory: useApiMutation(() => AiCreditEndpoints.clearHistory(false), { success: (r) => `${plural(r.count, "entry", "entries")} cleared`, invalidate }),
    grant: useApiMutation(AiCreditEndpoints.grant, { success: "Balance updated", silentError: true, invalidate }),
    setMetered: useApiMutation(AiCreditEndpoints.setMetered, { success: (_r, on) => (on ? "Tokens are counted" : "Tokens aren't counted"), invalidate }),
  }
}
