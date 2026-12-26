import { AiEndpoints } from "../endpoints/ai.endpoints"
import type { AiFeature } from "../types/ai.types"
import { AFFECTS } from "./queryKeys"
import { useApiMutation, useApiQuery } from "./useApi"

export const useAiStatus = (feature?: AiFeature) => useApiQuery(["ai", "status", feature ?? "any"], () => AiEndpoints.status(feature))

/** The panels show their own errors. Nothing a draft returns is saved until the person saves it. */
const draft = { silentError: true, invalidate: AFFECTS.ai }
export const useMealDraft = () => useApiMutation(AiEndpoints.draftMeal, draft)
export const useListDraft = () => useApiMutation(AiEndpoints.draftList, draft)
export const useUnitHint = () => useApiMutation(AiEndpoints.suggestUnits, draft)
export const useReceiptDraft = () => useApiMutation(AiEndpoints.draftReceipt, draft)
