import { Check, Column, Entity, Index } from "typeorm";
import { AppendOnlyEntity, ForeignKey } from "../../../shared/entities/baseEntity";

/** A one-time code sent by email. Only its keyed hash is stored. */
@Entity("auth_codes")
@Index(["userId", "purpose"])
@Check(`"purpose" IN ('verify_email','reset_password')`)
export class AuthCode extends AppendOnlyEntity {
  @Column({ name: "user_id", type: "uuid" })
  userId: string;
  @ForeignKey("User", "user_id", "CASCADE")
  user?: unknown;

  @Column({ type: "varchar", length: 20 })
  purpose: string;

  @Column({ name: "code_hash", type: "char", length: 64 })
  codeHash: string;

  @Column({ type: "smallint", default: 0 })
  attempts: number;

  @Column({ name: "expires_at", type: "timestamptz" })
  expiresAt: Date;

  @Column({ name: "consumed_at", type: "timestamptz", nullable: true })
  consumedAt: Date | null;
}
