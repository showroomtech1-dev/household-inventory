import type { AiProviderId } from "../../../infrastructure/ai/aiProvider";
import type { Unit } from "../../../shared/domain/units";
import type { AiFeature, AiKeyScope } from "../domain/features";

export type FeatureModels = Partial<Record<AiFeature, string>>;

export interface CredentialRecord {
  id: string;
  /** Null for a shared key. */
  userId: string | null;
  provider: AiProviderId;
  name: string | null;
  model: string;
  featureModels: FeatureModels;
  favoriteModels: string[];
  baseUrl: string | null;
  keyCiphertext: string;
  keyLast4: string;
  isActive: boolean;
  updatedAt: Date;
}
export type CredentialDTO = Omit<CredentialRecord, "userId" | "keyCiphertext">;

/** A key ready to use. Lives only for the length of one request. */
export interface ResolvedKey {
  keyId: string;
  apiKey: string;
  provider: AiProviderId;
  model: string;
  baseUrl: string | null;
  source: AiKeyScope;
}

export interface AiStatusDTO {
  available: boolean;
  source: AiKeyScope | null;
  provider: AiProviderId | null;
  providerLabel: string | null;
  model: string | null;
  storageReady: boolean;
  /** Null when nothing is counted: a person's own key, or counting switched off. */
  credits: { balance: number } | null;
}

export interface UsageEntry {
  userId: string;
  keySource: AiKeyScope;
  credentialId: string;
  provider: AiProviderId;
  model: string;
  feature: AiFeature;
  inputTokens: number;
  outputTokens: number;
  status: "ok" | "error";
  errorKind: string | null;
  superseded: boolean;
  durationMs: number;
}
export interface KeyUsageDTO {
  credentialId: string;
  model: string;
  requests: number;
  tokens: number;
  /** When the provider last said no, if nothing has worked since. */
  limitHitAt: Date | null;
}
export interface UsageReportDTO {
  requests: number;
  failures: number;
  tokens: number;
  people: number;
  averageMs: number;
  byFeature: { feature: AiFeature; requests: number; failures: number; tokens: number }[];
  byFailure: { errorKind: string; count: number }[];
}

export interface CreditTransactionDTO {
  id: string;
  type: "grant" | "adjustment" | "usage";
  amount: number;
  balanceAfter: number;
  feature: AiFeature | null;
  note: string | null;
  createdAt: Date;
}
export interface CreditAccountDTO {
  userId: string;
  fullName: string;
  email: string;
  balance: number;
  usedLast30Days: number;
}
export interface CreditSummaryDTO {
  metered: boolean;
  totalBalance: number;
  peopleWithTokens: number;
  usedLast30Days: number;
}

/** How a draft was made; every draft carries it. */
export interface DraftMeta {
  provider: AiProviderId;
  model: string;
  creditsCharged: number;
}
export interface DraftItem {
  /** Set when the household already has this item. */
  itemId: string | null;
  name: string;
  quantity: number;
  unit: Unit;
}
export interface MealDraftDTO extends DraftMeta {
  name: string;
  description: string;
  servings: number | null;
  ingredients: (DraftItem & { note: string; suggested: boolean })[];
  /** Fields the AI worked out rather than read. */
  suggestedFields: ("name" | "description" | "servings")[];
  followUpQuestions: string[];
}
export interface UnitHintDTO extends DraftMeta {
  /** Ways the item is usually bought, most common first. Empty when there is nothing sensible to say. */
  options: { quantity: number; unit: Unit; meaning: string }[];
}
export interface ListDraftDTO extends DraftMeta {
  items: (DraftItem & { suggested: boolean })[];
  unclear: string[];
}
export interface ReceiptDraftDTO extends DraftMeta {
  marketId: string | null;
  marketName: string;
  shoppedOn: string | null;
  items: (DraftItem & { totalPrice: number | null; suggested: boolean })[];
  /** The total printed on the receipt, and what the lines read from it add up to. */
  receiptTotal: number | null;
  itemsTotal: number;
  unclear: string[];
}
