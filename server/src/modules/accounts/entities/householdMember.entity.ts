import { Check, Column, Entity, Index } from "typeorm";
import { AppendOnlyEntity, ForeignKey } from "../../../shared/entities/baseEntity";

/** Who belongs to which household, and as what. `users.household_id` is the one they are in now, and always has a row here. */
@Entity("household_members")
@Index("UQ_household_members_person", ["userId", "householdId"], { unique: true })
@Check(`"role" IN ('owner','manager','helper')`)
export class HouseholdMember extends AppendOnlyEntity {
  @Column({ name: "household_id", type: "uuid" })
  householdId: string;
  @ForeignKey("Household", "household_id", "CASCADE")
  household?: unknown;

  @Column({ name: "user_id", type: "uuid" })
  userId: string;
  @ForeignKey("User", "user_id", "CASCADE")
  user?: unknown;

  @Column({ type: "varchar", length: 20 })
  role: string;
}
