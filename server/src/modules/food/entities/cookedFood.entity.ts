import { Check, Column, Entity, Index } from "typeorm";
import { BaseEntity, ForeignKey } from "../../../shared/entities/baseEntity";

/** One pot of food, from cooked to finished. */
@Entity("cooked_foods")
@Index(["householdId", "status", "cookedOn"])
@Check(`"portions" > 0 AND "portions_left" >= 0 AND "portions_left" <= "portions"`)
@Check(`"status" IN ('in_stock','running_low','finished')`)
export class CookedFood extends BaseEntity {
  @Column({ name: "household_id", type: "uuid" })
  householdId: string;
  @ForeignKey("Household", "household_id", "CASCADE")
  household?: unknown;

  /** The saved meal it was made from, if any. */
  @Column({ name: "meal_id", type: "uuid", nullable: true })
  mealId: string | null;
  @ForeignKey("Meal", "meal_id", "SET NULL", true)
  meal?: unknown;

  /** Its name on the day, kept even if the meal is renamed or removed later. */
  @Column({ type: "varchar", length: 120 })
  name: string;

  @Column({ name: "cooked_on", type: "date" })
  cookedOn: string;

  @Column({ type: "smallint" })
  portions: number;

  @Column({ name: "portions_left", type: "smallint" })
  portionsLeft: number;

  @Column({ type: "varchar", length: 12 })
  status: string;

  /** Someone said it is almost finished, whatever the count says. */
  @Column({ name: "flagged_low", type: "boolean", default: false })
  flaggedLow: boolean;

  /** When it finished, once it has. One alert per status change is keyed on this. */
  @Column({ name: "status_since", type: "timestamptz", default: () => "now()" })
  statusSince: Date;

  @Column({ type: "varchar", length: 300, nullable: true })
  note: string | null;

  @Column({ name: "created_by", type: "uuid", nullable: true })
  createdBy: string | null;
}
