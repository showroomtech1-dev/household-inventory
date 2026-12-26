import { Check, Column, Entity, Index } from "typeorm";
import { BaseEntity, ForeignKey } from "../../../shared/entities/baseEntity";

/** An AI provider key, sealed. `user_id` is null for the keys everyone shares. At most one per owner is in use. */
@Entity("ai_credentials")
@Index("UQ_ai_credentials_active_own", ["userId"], { unique: true, where: `"is_active" AND "user_id" IS NOT NULL AND "deleted_at" IS NULL` })
@Index("UQ_ai_credentials_active_platform", ["isActive"], { unique: true, where: `"is_active" AND "user_id" IS NULL AND "deleted_at" IS NULL` })
@Check(`"provider" IN ('anthropic','openai','gemini','ollama')`)
export class AiCredential extends BaseEntity {
  @Column({ name: "user_id", type: "uuid", nullable: true })
  userId: string | null;
  @ForeignKey("User", "user_id", "CASCADE", true)
  user?: unknown;

  @Column({ type: "varchar", length: 20 })
  provider: string;

  @Column({ type: "varchar", length: 60, nullable: true })
  name: string | null;

  @Column({ type: "varchar", length: 200 })
  model: string;

  /** { feature: modelId }. A feature is pinned on at most one of an owner's keys. */
  @Column({ name: "feature_models", type: "jsonb", default: {} })
  featureModels: Record<string, string>;

  @Column({ name: "favorite_models", type: "jsonb", default: [] })
  favoriteModels: string[];

  /** Ollama only. */
  @Column({ name: "base_url", type: "varchar", length: 500, nullable: true })
  baseUrl: string | null;

  @Column({ name: "key_ciphertext", type: "text" })
  keyCiphertext: string;

  @Column({ name: "key_last4", type: "varchar", length: 4, default: "" })
  keyLast4: string;

  @Column({ name: "is_active", type: "boolean", default: false })
  isActive: boolean;

  @Column({ name: "updated_by_id", type: "uuid", nullable: true })
  updatedById: string | null;
  @ForeignKey("User", "updated_by_id", "SET NULL", true)
  updatedBy?: unknown;
}
