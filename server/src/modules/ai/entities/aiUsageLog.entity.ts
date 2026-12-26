import { Check, Column, Entity, Index } from "typeorm";
import { AppendOnlyEntity, ForeignKey } from "../../../shared/entities/baseEntity";

/** One row per attempt: counts and outcome only. Never a prompt or a reply. */
@Entity("ai_usage_logs")
@Index("IDX_ai_usage_logs_source", ["keySource", "createdAt"])
@Index("IDX_ai_usage_logs_credential", ["credentialId", "createdAt"])
@Check(`"status" IN ('ok','error')`)
@Check(`"key_source" IN ('platform','own')`)
export class AiUsageLog extends AppendOnlyEntity {
  @Column({ name: "user_id", type: "uuid", nullable: true })
  userId: string | null;
  @ForeignKey("User", "user_id", "SET NULL", true)
  user?: unknown;

  @Column({ name: "key_source", type: "varchar", length: 10 })
  keySource: string;

  @Column({ name: "credential_id", type: "uuid" })
  credentialId: string;

  @Column({ type: "varchar", length: 20 })
  provider: string;

  @Column({ type: "varchar", length: 200 })
  model: string;

  @Column({ type: "varchar", length: 40 })
  feature: string;

  @Column({ name: "input_tokens", type: "int", default: 0 })
  inputTokens: number;

  @Column({ name: "output_tokens", type: "int", default: 0 })
  outputTokens: number;

  @Column({ type: "varchar", length: 10 })
  status: string;

  @Column({ name: "error_kind", type: "varchar", length: 30, nullable: true })
  errorKind: string | null;

  /** Another model took over, so reports count the request once. */
  @Column({ type: "boolean", default: false })
  superseded: boolean;

  @Column({ name: "duration_ms", type: "int" })
  durationMs: number;
}
