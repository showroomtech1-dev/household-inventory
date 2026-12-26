import type { z } from "zod";
import { env } from "../../../config/env";
import { AI_PROVIDER_LABELS, type AiGenerateResult, type AiImage, type AiProviderId, AiProviderError, type AiProviderResolver } from "../../../infrastructure/ai/aiProvider";
import { providerFor } from "../../../infrastructure/ai/providers";
import { logger } from "../../../infrastructure/logger/logger";
import type { Actor } from "../../../shared/http/actor";
import { AiRequestError, badOutput, explain, noKey } from "../domain/aiErrors";
import { type AiFeature, type AiKeyScope, MAX_BACKUPS } from "../domain/features";
import { describeRejection, parseJson } from "../domain/lenient";
import type { AiStatusDTO, ResolvedKey } from "../dto/ai.dto";
import { AiCredentialService } from "./aiCredential.service";
import { AiCreditService } from "./aiCredit.service";
import { AiUsageService } from "./aiUsage.service";

export interface GenerateJsonRequest<T> {
  feature: AiFeature;
  system: string;
  prompt: string;
  images?: AiImage[];
  /** The images are the request: a model that can't see them must fail rather than guess without them. */
  imagesRequired?: boolean;
  schema: z.ZodType<T, z.ZodTypeDef, unknown>;
  schemaName: string;
  jsonSchema: Record<string, unknown>;
  maxOutputTokens?: number;
  timeoutMs?: number;
  reasoning?: "low";
}
export interface GenerateJsonResult<T> {
  data: T;
  imagesIgnored: boolean;
  provider: AiProviderId;
  model: string;
  source: AiKeyScope;
  creditsCharged: number;
}
type Answer<T> = { value: T; result: AiGenerateResult };

const DEFAULT_MAX_OUTPUT = 16_000;
/** How long a model that hit a limit goes to the back of the queue. */
const COOL_OFF_MS: Partial<Record<string, number>> = { account: 10 * 60_000, rate_limit: 60_000 };
const NO_TOKENS = { inputTokens: 0, outputTokens: 0 };

/** The model answered, but not in a usable form. Carries the tokens so they are still logged. */
class UnusableReply extends Error {
  constructor(public readonly result: AiGenerateResult) {
    super("unusable reply");
  }
}
const kindOf = (err: unknown): string => (err instanceof AiProviderError ? err.kind : err instanceof UnusableReply ? "invalid_output" : "unavailable");
const isLimit = (kind: string): boolean => kind === "account" || kind === "rate_limit";

/** The only thing feature code calls. Features never see a vendor, a key or a vendor's error. */
export class AiService {
  static Instance = new AiService();
  /** "key:model" → when it may be tried first again. Per server; losing it costs one refused call. */
  private readonly coolingUntil = new Map<string, number>();
  constructor(
    private readonly providers: AiProviderResolver = providerFor,
    private readonly credentials = AiCredentialService.Instance,
    private readonly credits = AiCreditService.Instance,
    private readonly usage = AiUsageService.Instance,
  ) {}

  async status(actor: Actor, feature?: AiFeature): Promise<AiStatusDTO> {
    const key = await this.credentials.resolveFor(actor, feature);
    return {
      available: key !== null,
      source: key?.source ?? null,
      provider: key?.provider ?? null,
      providerLabel: key ? AI_PROVIDER_LABELS[key.provider] : null,
      model: key?.model ?? null,
      storageReady: this.credentials.storageReady,
      credits: key?.source === "platform" ? await this.credits.balanceFor(actor) : null,
    };
  }

  async generateJson<T>(actor: Actor, request: GenerateJsonRequest<T>): Promise<GenerateJsonResult<T>> {
    let imagesIgnored = false;
    const answered = await this.attempt(actor, request.feature, async (key) => {
      const asked = await this.ask(key, request);
      imagesIgnored = asked.imagesIgnored;
      return asked;
    });
    const { value, ...rest } = answered;
    return { data: value, imagesIgnored, ...rest };
  }

  /** One model: send, check, and ask once more with the reason when the reply can't be used. */
  private async ask<T>(key: ResolvedKey, r: GenerateJsonRequest<T>): Promise<Answer<T> & { imagesIgnored: boolean }> {
    const provider = this.providers(key.provider);
    let images = r.images ?? [];
    let imagesIgnored = false;
    const send = (prompt: string) =>
      provider.generate(key.apiKey, {
        model: key.model,
        baseUrl: key.baseUrl,
        timeoutMs: r.timeoutMs ?? env.ai.requestTimeoutMs,
        system: r.system,
        prompt,
        images,
        schemaName: r.schemaName,
        jsonSchema: r.jsonSchema,
        maxOutputTokens: r.maxOutputTokens ?? DEFAULT_MAX_OUTPUT,
        reasoning: r.reasoning,
      });
    const sendSeeing = async (prompt: string) => {
      try {
        return await send(prompt);
      } catch (err) {
        const cantSee = err instanceof AiProviderError && (err.kind === "invalid_request" || /image|vision|multimodal|modalit|pdf|document/i.test(err.detail));
        if (!images.length || r.imagesRequired || !cantSee) throw err;
        images = [];
        imagesIgnored = true;
        return send(prompt);
      }
    };
    const check = (text: string): { data: T } | { problem: string } => {
      const json = parseJson(text);
      const parsed = r.schema.safeParse(json);
      return parsed.success && json !== undefined ? { data: parsed.data } : { problem: describeRejection(json, parsed.error ?? null) };
    };

    let result = await sendSeeing(r.prompt);
    let checked = check(result.text);
    if ("problem" in checked) {
      const again = await sendSeeing(`${r.prompt}\n\nYour previous reply could not be used because ${checked.problem}. Reply again with only the JSON object, with every field present.`);
      result = { text: again.text, inputTokens: result.inputTokens + again.inputTokens, outputTokens: result.outputTokens + again.outputTokens };
      checked = check(again.text);
    }
    if ("problem" in checked) throw new UnusableReply(result);
    return { value: checked.data, result, imagesIgnored };
  }

  /** What every request shares: pick a key, check tokens, call, fall back to starred models on a limit, log, charge. */
  private async attempt<T>(actor: Actor, feature: AiFeature, call: (key: ResolvedKey) => Promise<Answer<T>>): Promise<{ value: T; provider: AiProviderId; model: string; source: AiKeyScope; creditsCharged: number }> {
    const chosen = await this.credentials.resolveFor(actor, feature);
    if (!chosen) throw noKey();
    // Backups belong to the same owner, so one check covers whichever model answers.
    const charge = chosen.source === "platform" ? await this.credits.charge(actor, feature) : null;
    let backups: ResolvedKey[] | null = null;
    const loadBackups = async () => (backups ??= (await this.credentials.backupsFor(actor, chosen)).filter((k) => !this.isCooling(k)).slice(0, MAX_BACKUPS));
    const queue = this.isCooling(chosen) ? [...(await loadBackups()), chosen] : [chosen];
    let chosenFailure: unknown;
    let backupsFailed = 0;

    for (let i = 0; ; i++) {
      const key = queue[i];
      const started = Date.now();
      const entry = { userId: actor.id, keySource: key.source, credentialId: key.keyId, provider: key.provider, model: key.model, feature };
      try {
        const { value, result } = await call(key);
        this.coolingUntil.delete(this.coolKey(key));
        await this.usage.record({ ...entry, ...this.tokens(result), status: "ok", errorKind: null, superseded: false, durationMs: Date.now() - started });
        const creditsCharged = charge ? await charge.settle(result.inputTokens + result.outputTokens) : 0;
        return { value, provider: key.provider, model: key.model, source: key.source, creditsCharged };
      } catch (err) {
        const kind = kindOf(err);
        const isBackup = key !== chosen;
        if (isBackup) backupsFailed++;
        else chosenFailure = err;
        if (isLimit(kind)) this.coolingUntil.set(this.coolKey(key), Date.now() + COOL_OFF_MS[kind]!);
        // A broken backup mustn't stop the others. Network trouble, refusals and bad answers never switch models.
        const mayMoveOn = isLimit(kind) || (isBackup && (kind === "auth" || kind === "invalid_request"));
        if (mayMoveOn && !isBackup && !backups) queue.push(...(await loadBackups()));
        const superseded = mayMoveOn && i + 1 < queue.length;
        await this.usage.record({ ...entry, ...(err instanceof UnusableReply ? this.tokens(err.result) : NO_TOKENS), status: "error", errorKind: kind, superseded, durationMs: Date.now() - started });
        this.log(feature, key, kind, err);
        if (superseded) continue;
        throw this.failure(chosenFailure ? chosen : key, chosenFailure ?? err, backupsFailed > 0 && isLimit(kindOf(chosenFailure ?? err)));
      }
    }
  }

  private tokens = ({ inputTokens, outputTokens }: AiGenerateResult) => ({ inputTokens, outputTokens });
  private coolKey = (key: ResolvedKey) => `${key.keyId}:${key.model}`;
  private isCooling = (key: ResolvedKey) => (this.coolingUntil.get(this.coolKey(key)) ?? 0) > Date.now();

  /** The vendor's own words go here and nowhere else. */
  private log(feature: AiFeature, key: ResolvedKey, kind: string, err: unknown): void {
    const vendor = err instanceof AiProviderError ? { status: err.status, detail: err.detail.slice(0, 600) } : {};
    const reply = err instanceof UnusableReply && env.nodeEnv === "development" ? { reply: err.result.text.slice(0, 300) } : {};
    logger.warn({ feature, keyId: key.keyId, provider: key.provider, model: key.model, kind, ...vendor, ...reply }, "AI request failed");
  }

  private failure(key: ResolvedKey, err: unknown, backupsTried: boolean): AiRequestError {
    if (err instanceof UnusableReply) return badOutput(key.model);
    const told = explain(err instanceof AiProviderError ? err.kind : "unavailable", key.provider, key.model, key.source);
    return backupsTried ? new AiRequestError(`${told.message} The backup models you starred couldn't run it either.`, told.statusCode, told.reason) : told;
  }
}
