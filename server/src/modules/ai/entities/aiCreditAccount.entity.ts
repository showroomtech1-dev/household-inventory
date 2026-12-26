import { Check, Column, Entity, Index, UpdateDateColumn } from "typeorm";
import { AppendOnlyEntity, ForeignKey, numericTransformer } from "../../../shared/entities/baseEntity";

/** A person's AI tokens for the shared keys. Only the locked statements in the repository change it. */
@Entity("ai_credit_accounts")
@Index("UQ_ai_credit_accounts_user", ["userId"], { unique: true })
@Check(`"balance" >= 0`)
export class AiCreditAccount extends AppendOnlyEntity {
  @Column({ name: "user_id", type: "uuid" })
  userId: string;
  @ForeignKey("User", "user_id", "CASCADE")
  user?: unknown;

  @Column({ type: "bigint", default: 0, transformer: numericTransformer })
  balance: number;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt: Date;
}
