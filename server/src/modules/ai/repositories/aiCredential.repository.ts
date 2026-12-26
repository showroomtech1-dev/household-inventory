import { IsNull } from "typeorm";
import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import { MAX_KEYS } from "../domain/features";
import type { CredentialRecord } from "../dto/ai.dto";
import { AiCredential } from "../entities/aiCredential.entity";

/** Whose keys: a person's id, or null for the shared ones. Every query is scoped by it. */
export type KeyOwner = string | null;
type NewCredential = Pick<CredentialRecord, "userId" | "provider" | "name" | "model" | "baseUrl" | "keyCiphertext" | "keyLast4" | "isActive"> & { updatedById: string };
export type CredentialPatch = Partial<Pick<CredentialRecord, "name" | "model" | "baseUrl" | "keyCiphertext" | "keyLast4" | "isActive" | "favoriteModels" | "featureModels">> & { updatedById: string };

const ownedBy = (owner: KeyOwner) => ({ userId: owner ?? IsNull() });

export class AiCredentialRepository extends BaseRepository<AiCredential> {
  static Instance = new AiCredentialRepository();
  private constructor() {
    super(AiCredential);
  }

  listFor(owner: KeyOwner, tx?: Tx): Promise<CredentialRecord[]> {
    return this.repo(tx).find({ where: ownedBy(owner), order: { createdAt: "ASC" }, take: MAX_KEYS }) as Promise<CredentialRecord[]>;
  }

  /** Locks the owner's keys, so two changes at once can't leave two in use. */
  async lockFor(owner: KeyOwner, tx: Tx): Promise<CredentialRecord[]> {
    await this.sql(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`homestock:ai-keys:${owner ?? "platform"}`], tx);
    return this.listFor(owner, tx);
  }

  findOwned(id: string, owner: KeyOwner, tx?: Tx): Promise<CredentialRecord | null> {
    return this.repo(tx).findOne({ where: { id, ...ownedBy(owner) } }) as Promise<CredentialRecord | null>;
  }

  add(data: NewCredential, tx: Tx): Promise<{ id: string }> {
    return this.create(data, tx);
  }

  change(id: string, patch: CredentialPatch, tx?: Tx): Promise<void> {
    return this.update(id, patch, tx);
  }

  async setActive(id: string, owner: KeyOwner, updatedById: string, tx: Tx): Promise<void> {
    await this.repo(tx).update({ ...ownedBy(owner), isActive: true }, { isActive: false });
    await this.change(id, { isActive: true, updatedById }, tx);
  }

  /** The row stays for the usage report; the key itself is destroyed. */
  async retire(id: string, updatedById: string, tx: Tx): Promise<void> {
    await this.change(id, { keyCiphertext: "", keyLast4: "", isActive: false, updatedById }, tx);
    await this.softDelete(id, tx);
  }
}
