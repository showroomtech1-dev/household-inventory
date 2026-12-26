export const AI_PROVIDERS = ["anthropic", "openai", "gemini", "ollama"] as const;
export type AiProviderId = (typeof AI_PROVIDERS)[number];
export const AI_PROVIDER_LABELS: Record<AiProviderId, string> = { anthropic: "Anthropic", openai: "OpenAI", gemini: "Google Gemini", ollama: "Ollama" };

export const AI_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const;
/** A photo or a PDF, base64 encoded. Ollama can't read PDFs. */
export interface AiImage {
  mimeType: (typeof AI_IMAGE_TYPES)[number];
  data: string;
}

export interface AiGenerateRequest {
  model: string;
  timeoutMs: number;
  /** Ollama only. */
  baseUrl?: string | null;
  system: string;
  prompt: string;
  /** A model that can't see must fail with kind "invalid_request". */
  images: AiImage[];
  schemaName: string;
  /** Every property in `required`, additionalProperties: false. */
  jsonSchema: Record<string, unknown>;
  maxOutputTokens: number;
  /** One quick decision: adapters that can safely turn thinking down do. */
  reasoning?: "low";
}
export interface AiGenerateResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
}
export type AiModelTier = "capable" | "balanced" | "fast";
export interface AiModelInfo {
  id: string;
  label: string;
  tier: AiModelTier | null;
}

/** One vendor. The rest of the app never sees anything more specific than this. */
export interface AiProvider {
  readonly id: AiProviderId;
  generate(apiKey: string, request: AiGenerateRequest): Promise<AiGenerateResult>;
  /** Doubles as the key check: a bad key must fail with kind "auth". */
  listModels(apiKey: string, baseUrl?: string | null): Promise<AiModelInfo[]>;
}
export type AiProviderResolver = (id: AiProviderId) => AiProvider;

/** Checking a key should answer quickly or not at all. */
export const LIST_TIMEOUT_MS = 20_000;

export type AiErrorKind = "auth" | "account" | "rate_limit" | "invalid_request" | "refused" | "truncated" | "unavailable";

export class AiProviderError extends Error {
  constructor(
    public readonly kind: AiErrorKind,
    /** The vendor's own words: for logs only, never for a client. */
    public readonly detail: string,
    public readonly status?: number,
  ) {
    super(`AI provider error (${kind}): ${detail}`);
    this.name = "AiProviderError";
  }
}

/** Plan, quota or balance. Checked first: vendors report it as 400, 402, 403 or 429. */
export function isAccountProblem(status: number | undefined, message: string): boolean {
  return status === 402 || /subscri|upgrade your|quota|billing|credit balance|insufficient (balance|credit|fund)|payment required|paid plan|free tier/i.test(message);
}

/** The shared end of every adapter's `normalise`, after the vendor's own special cases. */
export function kindFromStatus(status: number | undefined, message: string): AiErrorKind {
  if (isAccountProblem(status, message)) return "account";
  if (status === 401 || status === 403) return "auth";
  if (status === 429) return "rate_limit";
  if (status !== undefined && status >= 400 && status < 500 && status !== 408) return "invalid_request";
  return "unavailable";
}

export function toProviderError(err: unknown, status: number | undefined): AiProviderError {
  if (err instanceof AiProviderError) return err;
  const message = err instanceof Error ? err.message : String(err);
  // "fetch failed" says nothing by itself; the reason is one level down.
  const cause = err instanceof Error && err.cause instanceof Error ? `: ${err.cause.message}` : "";
  return new AiProviderError(kindFromStatus(status, message), message + cause, status);
}
