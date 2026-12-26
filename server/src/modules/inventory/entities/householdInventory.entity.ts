import { Check, Column, Entity, Index } from "typeorm";
import { BaseEntity, ForeignKey, numericTransformer } from "../../../shared/entities/baseEntity";

const amount = { type: "numeric", precision: 12, scale: 3, transformer: numericTransformer } as const;

@Entity("household_inventories")
@Index("UQ_household_inventories_item", ["householdId", "itemId"], { unique: true, where: `"deleted_at" IS NULL` })
@Index(["householdId", "status"])
@Check(`"quantity" >= 0`)
@Check(`"min_quantity" IS NULL OR "min_quantity" >= 0`)
@Check(`"status" IN ('in_stock','running_low','finished')`)
export class HouseholdInventory extends BaseEntity {
  @Column({ name: "household_id", type: "uuid" })
  householdId: string;
  @ForeignKey("Household", "household_id", "CASCADE")
  household?: unknown;

  @Column({ name: "item_id", type: "uuid" })
  itemId: string;
  @ForeignKey("Item", "item_id", "CASCADE")
  item?: unknown;

  @Column({ ...amount })
  quantity: number;

  @Column({ type: "varchar", length: 12 })
  unit: string;

  @Column({ name: "min_quantity", ...amount, nullable: true })
  minQuantity: number | null;

  @Column({ type: "varchar", length: 12 })
  status: string;

  /** The person said it is almost finished, whatever the number says. Cleared by the next restock. */
  @Column({ name: "flagged_low", type: "boolean", default: false })
  flaggedLow: boolean;

  /** Start of the current status. One notification per status change is keyed on this. */
  @Column({ name: "status_since", type: "timestamptz", default: () => "now()" })
  statusSince: Date;

  @Column({ name: "last_restocked_at", type: "timestamptz", nullable: true })
  lastRestockedAt: Date | null;

  @Column({ type: "varchar", length: 300, nullable: true })
  note: string | null;

  @Column({ name: "created_by", type: "uuid", nullable: true })
  createdBy: string | null;
}
