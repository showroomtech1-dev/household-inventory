import type { Unit } from "../utils/units"
import type { Id, ISODateTime, ISODay } from "./api.types"

/** Mirrors server/src/modules/ai/dto/ai.dto.ts and domain/features.ts. */
export type AiProviderId = "anthropic" | "openai" | "gemini" | "ollama"
export type AiFeature = "meal_draft" | "list_draft" | "receipt_draft" | "unit_hint"
/** platform: shared keys from whoever runs HomeStock. own: a person's own keys. */
export type AiKeyScope = "platform" | "own"
export type AiModelTier = "capable" | "balanced" | "fast"

export interface AiStatus {
  available: boolean
  source: AiKeyScope | null
  provider: AiProviderId | null
  providerLabel: string | null
  model: string | null
  storageReady: boolean
  /** Null when nothing is counted: your own key, or counting switched off. */
  credits: { balance: number } | null
}
export interface AiModel {
  id: string
  label: string
  tier: AiModelTier | null
}
export interface AiKey {
  id: Id
  provider: AiProviderId
  name: string | null
  model: string
  featureModels: Partial<Record<AiFeature, string>>
  favoriteModels: string[]
  baseUrl: string | null
  keyLast4: string
  isActive: boolean
  updatedAt: ISODateTime
}
export interface AiKeyList {
  keys: AiKey[]
  storageReady: boolean
}
export interface AiKeyUsage {
  credentialId: Id
  model: string
  requests: number
  tokens: number
  limitHitAt: ISODateTime | null
}
export interface KeyCheckInput {
  provider: AiProviderId
  apiKey: string
  baseUrl: string | null
}
export type AddKeyInput = KeyCheckInput & { name: string | null; model: string }
export type UpdateKeyInput = Partial<Omit<AddKeyInput, "provider">>

export interface AiUsageReport {
  requests: number
  failures: number
  tokens: number
  people: number
  averageMs: number
  byFeature: { feature: AiFeature; requests: number; failures: number; tokens: number }[]
  byFailure: { errorKind: string; count: number }[]
}
export interface CreditTransaction {
  id: Id
  type: "grant" | "adjustment" | "usage"
  amount: number
  balanceAfter: number
  feature: AiFeature | null
  note: string | null
  createdAt: ISODateTime
}
export interface CreditAccount {
  userId: Id
  fullName: string
  email: string
  balance: number
  usedLast30Days: number
}
export interface CreditSummary {
  metered: boolean
  totalBalance: number
  peopleWithTokens: number
  usedLast30Days: number
}

interface DraftMeta {
  provider: AiProviderId
  model: string
  creditsCharged: number
}
interface DraftItem {
  itemId: Id | null
  name: string
  quantity: number
  unit: Unit
  /** The AI worked this out rather than reading it. */
  suggested: boolean
}
export interface MealDraftInput {
  description: string
  answers: { question: string; answer: string }[]
  current?: { name: string; description: string; servings: string; ingredients: { name: string; quantity: string; unit: Unit }[] }
}
export interface MealDraft extends DraftMeta {
  name: string
  description: string
  servings: number | null
  ingredients: (DraftItem & { note: string })[]
  suggestedFields: ("name" | "description" | "servings")[]
  followUpQuestions: string[]
}
export interface ListDraft extends DraftMeta {
  items: DraftItem[]
  unclear: string[]
}
export interface UnitOption {
  quantity: number
  unit: Unit
  meaning: string
}
export interface UnitHint extends DraftMeta {
  options: UnitOption[]
}
export interface PhotoInput {
  mimeType: string
  /** Base64, with no data: prefix. */
  data: string
}
export interface ReceiptDraft extends DraftMeta {
  marketId: Id | null
  marketName: string
  shoppedOn: ISODay | null
  items: (DraftItem & { totalPrice: number | null })[]
  receiptTotal: number | null
  itemsTotal: number
  unclear: string[]
}
