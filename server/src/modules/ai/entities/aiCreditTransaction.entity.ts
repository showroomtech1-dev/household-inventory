import { Check, Column, Entity, Index } from "typeorm";
import { AppendOnlyEntity, ForeignKey, numericTransformer } from "../../../shared/entities/baseEntity";

/** The record of every token granted and used. Rows are never changed, except to hide them from the person's own history. */
@Entity("ai_credit_transactions")
@Index("IDX_ai_credit_transactions_user", ["userId", "createdAt"])
@Check(`"type" IN ('grant','adjustment','usage')`)
export class AiCreditTransaction extends AppendOnlyEntity {
  @Column({ name: "user_id", type: "uuid" })
  userId: string;
  @ForeignKey("User", "user_id", "CASCADE")
  user?: unknown;

  @Column({ type: "varchar", length: 12 })
  type: string;

  @Column({ type: "bigint", transformer: numericTransformer })
  amount: number;

  @Column({ name: "balance_after", type: "bigint", transformer: numericTransformer })
  balanceAfter: number;

  @Column({ type: "varchar", length: 40, nullable: true })
  feature: string | null;

  @Column({ type: "varchar", length: 200, nullable: true })
  note: string | null;

  @Column({ name: "actor_id", type: "uuid", nullable: true })
  actorId: string | null;
  @ForeignKey("User", "actor_id", "SET NULL", true)
  actor?: unknown;

  @Column({ name: "hidden_at", type: "timestamptz", nullable: true })
  hiddenAt: Date | null;
}
