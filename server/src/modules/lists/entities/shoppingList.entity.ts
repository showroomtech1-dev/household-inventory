import { Check, Column, Entity, Index } from "typeorm";
import { BaseEntity, ForeignKey } from "../../../shared/entities/baseEntity";

@Entity("shopping_lists")
@Index(["householdId", "status", "createdAt"])
@Check(`"status" IN ('active','completed')`)
export class ShoppingList extends BaseEntity {
  @Column({ name: "household_id", type: "uuid" })
  householdId: string;
  @ForeignKey("Household", "household_id", "CASCADE")
  household?: unknown;

  /** Where the person plans to shop. The trip records where they actually did. */
  @Column({ name: "market_id", type: "uuid", nullable: true })
  marketId: string | null;
  @ForeignKey("Market", "market_id", "SET NULL", true)
  market?: unknown;

  @Column({ type: "varchar", length: 120 })
  name: string;

  @Column({ type: "varchar", length: 12, default: "active" })
  status: string;

  @Column({ name: "planned_for", type: "date", nullable: true })
  plannedFor: string | null;

  @Column({ type: "varchar", length: 500, nullable: true })
  notes: string | null;

  @Column({ name: "completed_at", type: "timestamptz", nullable: true })
  completedAt: Date | null;

  @Column({ name: "created_by", type: "uuid", nullable: true })
  createdBy: string | null;
}
