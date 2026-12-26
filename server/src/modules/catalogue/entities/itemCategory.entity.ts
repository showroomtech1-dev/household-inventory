import { Column, Entity, Index } from "typeorm";
import { BaseEntity, ForeignKey } from "../../../shared/entities/baseEntity";

/** `householdId` null = a built-in category every household sees. */
@Entity("item_categories")
@Index("UQ_item_categories_name", ["householdId", "name"], { unique: true, where: `"deleted_at" IS NULL` })
export class ItemCategory extends BaseEntity {
  @Column({ name: "household_id", type: "uuid", nullable: true })
  householdId: string | null;
  @ForeignKey("Household", "household_id", "CASCADE", true)
  household?: unknown;

  @Column({ type: "varchar", length: 60 })
  name: string;

  @Column({ name: "sort_order", type: "smallint", default: 100 })
  sortOrder: number;
}
