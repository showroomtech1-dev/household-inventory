import { useAuth } from "../contexts/AuthContext"
import { AiKeyEndpoints } from "../endpoints/ai.endpoints"
import type { AddKeyInput, AiFeature, AiKeyScope, KeyCheckInput, UpdateKeyInput } from "../types/ai.types"
import { localInputToIso, todayIn } from "../utils/formatDate"
import { AFFECTS } from "./queryKeys"
import { useApiMutation, useApiQuery } from "./useApi"

export const useAiKeys = (scope: AiKeyScope) => useApiQuery(["ai", "keys", scope], () => AiKeyEndpoints.fetchAll(scope))

/** Each key's work since midnight where the person is. */
export function useAiKeyUsage(scope: AiKeyScope) {
  const { timeZone } = useAuth()
  const since = localInputToIso(`${todayIn(timeZone)}T00:00`, timeZone)
  return useApiQuery(["ai", "key-usage", scope, since], () => AiKeyEndpoints.usageSince(scope, since))
}

/** Asks the provider, so it is kept for a while and only fetched when a picker opens. Not under "ai": spending tokens doesn't change it. */
export const useAiKeyModels = (scope: AiKeyScope, keyId: string | null) => useApiQuery(["ai-key-models", scope, keyId], () => AiKeyEndpoints.modelsForSaved(scope, keyId!), { enabled: keyId !== null, staleTime: 10 * 60_000 })

export function useAiKeyActions(scope: AiKeyScope) {
  const invalidate = AFFECTS.ai
  const withModels = [...AFFECTS.ai, ["ai-key-models", scope]]
  return {
    check: useApiMutation((v: KeyCheckInput) => AiKeyEndpoints.modelsForNew(scope, v), { silentError: true }),
    add: useApiMutation((v: AddKeyInput) => AiKeyEndpoints.add(scope, v), { success: "Key saved", silentError: true, invalidate }),
    update: useApiMutation((v: UpdateKeyInput & { id: string }) => AiKeyEndpoints.update(scope, v.id, { name: v.name, model: v.model, apiKey: v.apiKey, baseUrl: v.baseUrl }), {
      success: "Key updated",
      silentError: true,
      invalidate: withModels,
    }),
    remove: useApiMutation((id: string) => AiKeyEndpoints.remove(scope, id), { success: "Key removed", invalidate }),
    activate: useApiMutation((id: string) => AiKeyEndpoints.activate(scope, id), { success: "Now using that key", invalidate }),
    setModel: useApiMutation((v: { id: string; model: string }) => AiKeyEndpoints.setModel(scope, v.id, v.model), { success: (_r, v) => `Now using ${v.model}`, invalidate }),
    setFavourites: useApiMutation((v: { id: string; models: string[] }) => AiKeyEndpoints.setFavourites(scope, v.id, v.models), { invalidate }),
    pin: useApiMutation((v: { feature: AiFeature; keyId: string; model: string }) => AiKeyEndpoints.pinFeature(scope, v.feature, v.keyId, v.model), { success: "Saved", invalidate }),
    unpin: useApiMutation((feature: AiFeature) => AiKeyEndpoints.unpinFeature(scope, feature), { success: "Back to the key in use", invalidate }),
  }
}
