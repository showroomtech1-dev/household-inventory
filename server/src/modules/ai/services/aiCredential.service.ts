import { can, type Permission } from "../../../config/permissions";
import { env } from "../../../config/env";
import { AI_PROVIDER_LABELS, type AiModelInfo, type AiProviderId, AiProviderError, type AiProviderResolver } from "../../../infrastructure/ai/aiProvider";
import { providerFor } from "../../../infrastructure/ai/providers";
import { checkServerAddress } from "../../../infrastructure/ai/serverAddress";
import { logger } from "../../../infrastructure/logger/logger";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import { open, seal } from "../../../shared/utils/secretBox";
import { type AiFeature, type AiKeyScope, MAX_KEYS } from "../domain/features";
import type { CredentialDTO, CredentialRecord, ResolvedKey } from "../dto/ai.dto";
import { AiCredentialRepository, type KeyOwner } from "../repositories/aiCredential.repository";
import type { AddKeyInput, KeyCheckInput, UpdateKeyInput } from "../validators/ai.schema";

const SCOPE_PERMISSION: Record<AiKeyScope, Permission> = { own: "ai.ownkey", platform: "ai.managekeys" };
/** Bound into the sealed key, so it only opens for the owner and provider it was saved for. */
const contextOf = (owner: KeyOwner, provider: AiProviderId) => `homestock:${owner ?? "platform"}:${provider}`;
/** The end of a short key would give most of it away. */
const last4 = (apiKey: string) => (apiKey.length >= 12 ? apiKey.slice(-4) : "");
const toDTO = ({ userId: _owner, keyCiphertext: _sealed, ...rest }: CredentialRecord): CredentialDTO => rest;

/** Saves AI keys, and decides which one a request runs on. A key is never returned or logged. */
export class AiCredentialService {
  static Instance = new AiCredentialService();
  constructor(
    private readonly providers: AiProviderResolver = providerFor,
    private readonly credentials = AiCredentialRepository.Instance,
  ) {}

  get storageReady(): boolean {
    return Boolean(env.ai.keysSecret);
  }

  private ownerFor(actor: Actor, scope: AiKeyScope): KeyOwner {
    if (!can(actor, SCOPE_PERMISSION[scope])) throw AppError.forbidden();
    return scope === "own" ? actor.id : null;
  }
  private async owned(id: string, owner: KeyOwner, tx?: Tx): Promise<CredentialRecord> {
    const row = await this.credentials.findOwned(id, owner, tx);
    if (!row) throw AppError.notFound("Key not found");
    return row;
  }
  private secret(): string {
    if (!env.ai.keysSecret) throw AppError.unavailable("AI keys can't be saved until AI_KEYS_SECRET is set on the server.");
    return env.ai.keysSecret;
  }
  /** Changes to the shared keys spend someone else's money, so they leave a trace. The key itself never does. */
  private audit(actor: Actor, scope: AiKeyScope, action: string, keyId: string, extra: object = {}): void {
    if (scope === "platform") logger.info({ actorId: actor.id, keyId, action, ...extra }, "shared AI key changed");
  }

  async list(actor: Actor, scope: AiKeyScope): Promise<CredentialDTO[]> {
    return (await this.credentials.listFor(this.ownerFor(actor, scope))).map(toDTO);
  }

  private address(provider: AiProviderId, baseUrl: string | null | undefined): string | null {
    if (provider !== "ollama" || !baseUrl) return null;
    const checked = checkServerAddress(baseUrl, env.isProduction);
    if (!checked.ok) throw AppError.unprocessable(checked.message, [{ field: "baseUrl", message: checked.message }]);
    return checked.url;
  }

  /** Asks the provider for its models, which also proves the key works. */
  private async check(provider: AiProviderId, apiKey: string, baseUrl: string | null): Promise<AiModelInfo[]> {
    try {
      return await this.providers(provider).listModels(apiKey, baseUrl);
    } catch (err) {
      const e = err instanceof AiProviderError ? err : new AiProviderError("unavailable", String(err));
      logger.warn({ provider, kind: e.kind, status: e.status, detail: e.detail.slice(0, 600) }, "AI key check failed");
      const name = AI_PROVIDER_LABELS[provider];
      if (e.kind === "auth") throw AppError.unprocessable(`${name} did not accept this API key.`, [{ field: "apiKey", message: `${name} did not accept this API key.` }]);
      const field = baseUrl ? "baseUrl" : "apiKey";
      const message = `${name} could not be reached to check this key. Try again in a moment.`;
      throw new AppError(message, 502, [{ field, message }]);
    }
  }

  modelsForNewKey(actor: Actor, scope: AiKeyScope, input: KeyCheckInput): Promise<AiModelInfo[]> {
    this.ownerFor(actor, scope);
    return this.check(input.provider, input.apiKey, this.address(input.provider, input.baseUrl));
  }

  async modelsForSavedKey(actor: Actor, scope: AiKeyScope, id: string): Promise<AiModelInfo[]> {
    const row = await this.owned(id, this.ownerFor(actor, scope));
    return this.check(row.provider, this.reveal(row), row.baseUrl);
  }

  private reveal(row: CredentialRecord): string {
    const apiKey = open(row.keyCiphertext, this.secret(), contextOf(row.userId, row.provider));
    if (apiKey === null) throw AppError.unprocessable("This saved key can no longer be read. Enter it again.", [{ field: "apiKey", message: "Enter this key again" }]);
    return apiKey;
  }

  async add(actor: Actor, scope: AiKeyScope, input: AddKeyInput): Promise<CredentialDTO> {
    const owner = this.ownerFor(actor, scope);
    const secret = this.secret();
    const baseUrl = this.address(input.provider, input.baseUrl);
    await this.check(input.provider, input.apiKey, baseUrl);
    const id = await runInTransaction(async (tx) => {
      const existing = await this.credentials.lockFor(owner, tx);
      if (existing.length >= MAX_KEYS) throw AppError.conflict(`You can save up to ${MAX_KEYS} keys. Remove one first.`);
      const row = await this.credentials.add(
        {
          userId: owner,
          provider: input.provider,
          name: input.name ?? null,
          model: input.model,
          baseUrl,
          keyCiphertext: seal(input.apiKey, secret, contextOf(owner, input.provider)),
          keyLast4: last4(input.apiKey),
          isActive: !existing.some((k) => k.isActive),
          updatedById: actor.id,
        },
        tx,
      );
      return row.id;
    });
    this.audit(actor, scope, "added", id, { provider: input.provider });
    return toDTO(await this.owned(id, owner));
  }

  /** The key can be left out: then only the name, model or address changes. */
  async change(actor: Actor, scope: AiKeyScope, id: string, input: UpdateKeyInput): Promise<CredentialDTO> {
    const owner = this.ownerFor(actor, scope);
    const row = await this.owned(id, owner);
    if (input.apiKey !== undefined && row.provider !== "ollama" && input.apiKey.length < 10) {
      const message = "That key looks too short. Copy the whole key.";
      throw AppError.unprocessable(message, [{ field: "apiKey", message }]);
    }
    const baseUrl = input.baseUrl === undefined ? row.baseUrl : this.address(row.provider, input.baseUrl);
    if (input.apiKey !== undefined || baseUrl !== row.baseUrl) await this.check(row.provider, input.apiKey ?? this.reveal(row), baseUrl);
    const key = input.apiKey === undefined ? {} : { keyCiphertext: seal(input.apiKey, this.secret(), contextOf(owner, row.provider)), keyLast4: last4(input.apiKey) };
    await this.credentials.change(id, { name: input.name, model: input.model, baseUrl, ...key, updatedById: actor.id });
    this.audit(actor, scope, "changed", id, { newKey: input.apiKey !== undefined, model: input.model });
    return toDTO(await this.owned(id, owner));
  }

  async activate(actor: Actor, scope: AiKeyScope, id: string): Promise<void> {
    const owner = this.ownerFor(actor, scope);
    await runInTransaction(async (tx) => {
      const keys = await this.credentials.lockFor(owner, tx);
      if (!keys.some((k) => k.id === id)) throw AppError.notFound("Key not found");
      await this.credentials.setActive(id, owner, actor.id, tx);
    });
    this.audit(actor, scope, "activated", id);
  }

  async setModel(actor: Actor, scope: AiKeyScope, id: string, model: string): Promise<void> {
    await this.owned(id, this.ownerFor(actor, scope));
    await this.credentials.change(id, { model, updatedById: actor.id });
    this.audit(actor, scope, "model", id, { model });
  }

  async setFavoriteModels(actor: Actor, scope: AiKeyScope, id: string, models: string[]): Promise<void> {
    await this.owned(id, this.ownerFor(actor, scope));
    await this.credentials.change(id, { favoriteModels: [...new Set(models)], updatedById: actor.id });
  }

  async remove(actor: Actor, scope: AiKeyScope, id: string): Promise<void> {
    const owner = this.ownerFor(actor, scope);
    await runInTransaction(async (tx) => {
      const keys = await this.credentials.lockFor(owner, tx);
      const row = keys.find((k) => k.id === id);
      if (!row) throw AppError.notFound("Key not found");
      await this.credentials.retire(id, actor.id, tx);
      const next = keys.find((k) => k.id !== id);
      if (row.isActive && next) await this.credentials.setActive(next.id, owner, actor.id, tx);
    });
    this.audit(actor, scope, "removed", id);
  }

  /** Pins a feature to one key and model, or (with null) sends it back to the key in use. */
  async setFeatureModel(actor: Actor, scope: AiKeyScope, feature: AiFeature, choice: { keyId: string; model: string } | null): Promise<void> {
    const owner = this.ownerFor(actor, scope);
    await runInTransaction(async (tx) => {
      const keys = await this.credentials.lockFor(owner, tx);
      if (choice && !keys.some((k) => k.id === choice.keyId)) throw AppError.unprocessable("Save that key first.", [{ field: "keyId", message: "Save that key first." }]);
      for (const key of keys) {
        const { [feature]: pinned, ...others } = key.featureModels;
        const model = key.id === choice?.keyId ? choice.model : undefined;
        if (pinned !== model) await this.credentials.change(key.id, { featureModels: model ? { ...others, [feature]: model } : others, updatedById: actor.id }, tx);
      }
    });
    this.audit(actor, scope, "feature", choice?.keyId ?? "", { feature, model: choice?.model ?? null });
  }

  /** The key a request runs on: the person's own first, then the shared one; a pinned key before the one in use. */
  async resolveFor(actor: Actor, feature?: AiFeature): Promise<ResolvedKey | null> {
    if (!env.ai.keysSecret) return null;
    for (const source of ["own", "platform"] as const) {
      if (source === "own" && !can(actor, "ai.ownkey")) continue;
      const keys = await this.credentials.listFor(source === "own" ? actor.id : null);
      const pinned = feature && keys.find((k) => k.featureModels[feature]);
      for (const [row, model] of [
        [pinned, feature && pinned?.featureModels[feature]],
        [keys.find((k) => k.isActive), undefined],
      ] as const) {
        const ready = row && this.ready(row, model ?? row.model, source);
        if (ready) return ready;
      }
    }
    return null;
  }

  /** The starred models of the same owner, the chosen key's first. Starring is how someone opts in, so nothing starred means no backups. */
  async backupsFor(actor: Actor, chosen: ResolvedKey): Promise<ResolvedKey[]> {
    const keys = await this.credentials.listFor(chosen.source === "own" ? actor.id : null);
    return [...keys.filter((k) => k.id === chosen.keyId), ...keys.filter((k) => k.id !== chosen.keyId)]
      .flatMap((k) => k.favoriteModels.map((model) => this.ready(k, model, chosen.source)))
      .filter((k): k is ResolvedKey => k !== null && !(k.keyId === chosen.keyId && k.model === chosen.model));
  }

  /** Null when the key won't open, for instance after AI_KEYS_SECRET changed. */
  private ready(row: CredentialRecord, model: string, source: AiKeyScope): ResolvedKey | null {
    const apiKey = env.ai.keysSecret ? open(row.keyCiphertext, env.ai.keysSecret, contextOf(row.userId, row.provider)) : null;
    if (apiKey === null) return null;
    return { keyId: row.id, apiKey, provider: row.provider, model, baseUrl: row.baseUrl, source };
  }
}
