import { wrapCall } from "../transport/http"
import type {
  AddKeyInput,
  AiFeature,
  AiKey,
  AiKeyList,
  AiKeyScope,
  AiKeyUsage,
  AiModel,
  AiStatus,
  AiUsageReport,
  CreditAccount,
  CreditSummary,
  CreditTransaction,
  KeyCheckInput,
  ListDraft,
  MealDraft,
  MealDraftInput,
  PhotoInput,
  ReceiptDraft,
  UnitHint,
  UpdateKeyInput,
} from "../types/ai.types"
import type { ListParams } from "../types/api.types"

/** The provider is asked before answering, so these outlast the usual limit. */
const PROVIDER_CHECK = { timeout: 30_000 }
/** A little above the server's own limit for one answer. */
const GENERATION = { timeout: 120_000 }

export const AiEndpoints = {
  status: (feature?: AiFeature) => wrapCall<AiStatus>("GET", "/ai/status", { feature }),
  draftMeal: (payload: MealDraftInput) => wrapCall<MealDraft>("POST", "/ai/meal-draft", payload, GENERATION),
  draftList: (text: string) => wrapCall<ListDraft>("POST", "/ai/list-draft", { text }, GENERATION),
  suggestUnits: (name: string) => wrapCall<UnitHint>("POST", "/ai/unit-hint", { name }, GENERATION),
  draftReceipt: (images: PhotoInput[]) => wrapCall<ReceiptDraft>("POST", "/ai/receipt-draft", { images }, GENERATION),
}

const base = (scope: AiKeyScope) => (scope === "own" ? "/ai/me" : "/ai/platform")
export const AiKeyEndpoints = {
  fetchAll: (scope: AiKeyScope) => wrapCall<AiKeyList>("GET", `${base(scope)}/credentials`),
  usageSince: (scope: AiKeyScope, since: string) => wrapCall<AiKeyUsage[]>("GET", `${base(scope)}/key-usage`, { since }),
  /** Doubles as the key check. Nothing is saved. */
  modelsForNew: (scope: AiKeyScope, payload: KeyCheckInput) => wrapCall<AiModel[]>("POST", `${base(scope)}/credentials/models`, payload, PROVIDER_CHECK),
  modelsForSaved: (scope: AiKeyScope, id: string) => wrapCall<AiModel[]>("POST", `${base(scope)}/credentials/${id}/models`, undefined, PROVIDER_CHECK),
  add: (scope: AiKeyScope, payload: AddKeyInput) => wrapCall<AiKey>("POST", `${base(scope)}/credentials`, payload, PROVIDER_CHECK),
  update: (scope: AiKeyScope, id: string, payload: UpdateKeyInput) => wrapCall<AiKey>("PUT", `${base(scope)}/credentials/${id}`, payload, PROVIDER_CHECK),
  remove: (scope: AiKeyScope, id: string) => wrapCall("DELETE", `${base(scope)}/credentials/${id}`),
  activate: (scope: AiKeyScope, id: string) => wrapCall("POST", `${base(scope)}/credentials/${id}/activate`),
  setModel: (scope: AiKeyScope, id: string, model: string) => wrapCall("PUT", `${base(scope)}/credentials/${id}/model`, { model }),
  setFavourites: (scope: AiKeyScope, id: string, models: string[]) => wrapCall("PUT", `${base(scope)}/credentials/${id}/favorite-models`, { models }),
  pinFeature: (scope: AiKeyScope, feature: AiFeature, keyId: string, model: string) => wrapCall("PUT", `${base(scope)}/feature-models/${feature}`, { keyId, model }),
  unpinFeature: (scope: AiKeyScope, feature: AiFeature) => wrapCall("DELETE", `${base(scope)}/feature-models/${feature}`),
}

export const AiCreditEndpoints = {
  history: (params: ListParams) => wrapCall<CreditTransaction[]>("GET", "/ai/me/credits", params),
  /** With `dryRun`, only counts what would go. */
  clearHistory: (dryRun: boolean) => wrapCall<{ count: number }>("POST", `/ai/me/credits/clear-history?dryRun=${dryRun}`),
  summary: () => wrapCall<CreditSummary>("GET", "/ai/platform/credits/summary"),
  accounts: (params: ListParams) => wrapCall<CreditAccount[]>("GET", "/ai/platform/credits/accounts", params),
  grant: (payload: { userId: string; tokens: number; note: string | null }) => wrapCall<{ balance: number }>("POST", "/ai/platform/credits/grants", payload),
  setMetered: (metered: boolean) => wrapCall("PUT", "/ai/platform/credits/metering", { metered }),
  usage: (days: number) => wrapCall<AiUsageReport>("GET", "/ai/platform/usage", { days }),
}
