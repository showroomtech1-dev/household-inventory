import { Check, Column, Entity, Index } from "typeorm";
import { AppendOnlyEntity, ForeignKey } from "../../../shared/entities/baseEntity";

/** An invitation still waiting for an answer. Accepting, declining or cancelling deletes it, so no stranger's address is kept. */
@Entity("household_invitations")
@Index("UQ_household_invitations_email", ["householdId", "email"], { unique: true })
@Index("UQ_household_invitations_token", ["tokenHash"], { unique: true })
@Index("IDX_household_invitations_email", ["email"])
@Check(`"role" IN ('manager','helper')`)
export class HouseholdInvitation extends AppendOnlyEntity {
  @Column({ name: "household_id", type: "uuid" })
  householdId: string;
  @ForeignKey("Household", "household_id", "CASCADE")
  household?: unknown;

  /** Always stored lower-cased. */
  @Column({ type: "varchar", length: 254 })
  email: string;

  @Column({ type: "varchar", length: 20 })
  role: string;

  /** SHA-256 of the token in the link. The link itself is shown once and never stored. */
  @Column({ name: "token_hash", type: "varchar", length: 64 })
  tokenHash: string;

  @Column({ name: "invited_by", type: "uuid", nullable: true })
  invitedBy: string | null;
  @ForeignKey("User", "invited_by", "SET NULL", true)
  inviter?: unknown;

  @Column({ name: "expires_at", type: "timestamptz" })
  expiresAt: Date;
}
