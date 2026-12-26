import { Column, Entity, Index } from "typeorm";
import { BaseEntity, ForeignKey } from "../../../shared/entities/baseEntity";

@Entity("meals")
@Index("UQ_meals_name", ["householdId", "normalizedName"], { unique: true, where: `"deleted_at" IS NULL` })
export class Meal extends BaseEntity {
  @Column({ name: "household_id", type: "uuid" })
  householdId: string;
  @ForeignKey("Household", "household_id", "CASCADE")
  household?: unknown;

  @Column({ type: "varchar", length: 120 })
  name: string;

  @Column({ name: "normalized_name", type: "varchar", length: 120 })
  normalizedName: string;

  @Column({ type: "varchar", length: 1000, nullable: true })
  description: string | null;

  @Column({ type: "smallint", default: 4 })
  servings: number;

  @Column({ name: "is_favourite", type: "boolean", default: false })
  isFavourite: boolean;

  @Column({ name: "times_planned", type: "int", default: 0 })
  timesPlanned: number;

  @Column({ name: "last_planned_at", type: "timestamptz", nullable: true })
  lastPlannedAt: Date | null;

  @Column({ name: "created_by", type: "uuid", nullable: true })
  createdBy: string | null;
}
