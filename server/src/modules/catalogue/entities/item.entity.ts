import { Column, Entity, Index } from "typeorm";
import { BaseEntity, ForeignKey } from "../../../shared/entities/baseEntity";

/** The household's central item catalogue. Meals, lists, stock, trips and prices all point here. */
@Entity("items")
@Index("UQ_items_name", ["householdId", "normalizedName"], { unique: true, where: `"deleted_at" IS NULL` })
export class Item extends BaseEntity {
  @Column({ name: "household_id", type: "uuid" })
  householdId: string;
  @ForeignKey("Household", "household_id", "CASCADE")
  household?: unknown;

  @Column({ name: "category_id", type: "uuid", nullable: true })
  categoryId: string | null;
  @ForeignKey("ItemCategory", "category_id", "SET NULL", true)
  category?: unknown;

  @Column({ type: "varchar", length: 120 })
  name: string;

  /** Comparison key: "Tomatoes" and "tomato" share one. See shared/domain/text.ts. */
  @Column({ name: "normalized_name", type: "varchar", length: 120 })
  normalizedName: string;

  @Column({ name: "default_unit", type: "varchar", length: 12, default: "piece" })
  defaultUnit: string;

  @Column({ name: "created_by", type: "uuid", nullable: true })
  createdBy: string | null;
}
