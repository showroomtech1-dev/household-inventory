import { Check, Column, Entity, Index, UpdateDateColumn } from "typeorm";
import { AppendOnlyEntity, ForeignKey } from "../../../shared/entities/baseEntity";

/** One row, for the shared keys. Tokens are counted unless someone deliberately switches that off. */
@Entity("ai_settings")
@Index("UQ_ai_settings_scope", ["scope"], { unique: true })
@Check(`"scope" = 'platform'`)
export class AiSetting extends AppendOnlyEntity {
  @Column({ type: "varchar", length: 10, default: "platform" })
  scope: string;

  @Column({ type: "boolean", default: true })
  metered: boolean;

  @Column({ name: "updated_by_id", type: "uuid", nullable: true })
  updatedById: string | null;
  @ForeignKey("User", "updated_by_id", "SET NULL", true)
  updatedBy?: unknown;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt: Date;
}
