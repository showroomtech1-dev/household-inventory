import { Column, Entity, Index } from "typeorm";
import { AppendOnlyEntity, ForeignKey } from "../../../shared/entities/baseEntity";

@Entity("idempotency_keys")
@Index("UQ_idempotency_user_key", ["userId", "key"], { unique: true })
@Index(["createdAt"])
export class IdempotencyKey extends AppendOnlyEntity {
  @Column({ name: "user_id", type: "uuid" })
  userId: string;
  @ForeignKey("User", "user_id", "CASCADE")
  user?: unknown;

  @Column({ type: "varchar", length: 100 })
  key: string;

  @Column({ name: "request_hash", type: "char", length: 64 })
  requestHash: string;

  /** Null while the first request is still running. */
  @Column({ name: "status_code", type: "smallint", nullable: true })
  statusCode: number | null;

  @Column({ type: "jsonb", nullable: true })
  response: unknown;
}
