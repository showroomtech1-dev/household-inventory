import { Check, Column, Entity, Index } from "typeorm";
import { BaseEntity, ForeignKey } from "../../../shared/entities/baseEntity";

@Entity("users")
@Index("UQ_users_email", ["email"], { unique: true })
@Index("UQ_users_google_id", ["googleId"], { unique: true, where: `"google_id" IS NOT NULL` })
@Check(`"status" IN ('active','disabled')`)
export class User extends BaseEntity {
  @Column({ name: "household_id", type: "uuid" })
  householdId: string;
  @ForeignKey("Household", "household_id")
  household?: unknown;

  @Column({ name: "sample_household_id", type: "uuid", nullable: true })
  sampleHouseholdId: string | null;
  @ForeignKey("Household", "sample_household_id", "SET NULL", true)
  sampleHousehold?: unknown;

  @Column({ name: "viewing_sample", type: "boolean", default: false })
  viewingSample: boolean;

  /** Always stored lower-cased. */
  @Column({ type: "varchar", length: 254 })
  email: string;

  @Column({ name: "full_name", type: "varchar", length: 120 })
  fullName: string;

  @Column({ name: "password_hash", type: "varchar", length: 100, nullable: true, select: false })
  passwordHash?: string | null;

  @Column({ name: "google_id", type: "varchar", length: 64, nullable: true })
  googleId: string | null;

  @Column({ name: "avatar_url", type: "varchar", length: 500, nullable: true })
  avatarUrl: string | null;

  @Column({ name: "email_verified_at", type: "timestamptz", nullable: true })
  emailVerifiedAt: Date | null;

  @Column({ name: "time_zone", type: "varchar", length: 64, default: "Africa/Lagos" })
  timeZone: string;

  /** Days an item may wait on a shopping list before we mention it. */
  @Column({ name: "stale_list_days", type: "smallint", default: 7 })
  staleListDays: number;

  @Column({ type: "varchar", length: 20, default: "active" })
  status: string;
}
