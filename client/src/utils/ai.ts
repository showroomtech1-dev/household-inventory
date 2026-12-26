import type { AiFeature, AiKey, AiModel, AiModelTier, AiProviderId } from "../types/ai.types"

export const PROVIDER_LABELS: Record<AiProviderId, string> = { anthropic: "Anthropic (Claude)", openai: "OpenAI (GPT)", gemini: "Google Gemini", ollama: "Ollama" }
export const PROVIDER_LINKS: Record<AiProviderId, { keys: string; pricing: string }> = {
  anthropic: { keys: "https://platform.claude.com/settings/keys", pricing: "https://claude.com/pricing#api" },
  openai: { keys: "https://platform.openai.com/api-keys", pricing: "https://openai.com/api/pricing" },
  gemini: { keys: "https://aistudio.google.com/apikey", pricing: "https://ai.google.dev/gemini-api/docs/pricing" },
  ollama: { keys: "https://ollama.com/settings/keys", pricing: "https://ollama.com/pricing" },
}
export const FEATURES: Record<AiFeature, { label: string; hint: string }> = {
  meal_draft: { label: "Describe a meal", hint: "Fills in a meal and its ingredients from a sentence." },
  list_draft: { label: "Type a whole list", hint: "Turns pasted or typed words into list items." },
  unit_hint: { label: "Suggest how many", hint: "Says how an item is usually sold, such as 1 portion of meat." },
  receipt_draft: { label: "Read a receipt", hint: "Fills in a shopping trip from a photo. Needs a model that can see pictures." },
}
export const TIER_LABELS: Record<AiModelTier, string> = { capable: "Most capable", balanced: "Balanced", fast: "Fast and cheap" }
/** Mirrors MAX_FAVORITE_MODELS on the server. */
export const MAX_FAVOURITES = 8

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 })
/** 950, 12.5K, 1.2M */
export const formatTokens = (n: number): string => compact.format(n)
export const keyLabel = (k: AiKey): string => k.name ?? (k.keyLast4 ? `${PROVIDER_LABELS[k.provider]} ending ${k.keyLast4}` : PROVIDER_LABELS[k.provider])

export interface ModelGroups {
  starred: AiModel[]
  others: AiModel[]
}
/** Starred first. A model in use or starred stays listed even when the provider no longer offers it. */
export function groupModels(models: AiModel[], favourites: string[], inUse?: string): ModelGroups {
  const known = (id: string): AiModel => models.find((m) => m.id === id) ?? { id, label: id, tier: null }
  const starred = favourites.map(known)
  const extra = inUse && !favourites.includes(inUse) && !models.some((m) => m.id === inUse) ? [known(inUse)] : []
  return { starred, others: [...extra, ...models.filter((m) => !favourites.includes(m.id))] }
}
