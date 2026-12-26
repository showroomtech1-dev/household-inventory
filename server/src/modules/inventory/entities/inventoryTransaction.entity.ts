import { Check, Column, Entity, Index } from "typeorm";
import { AppendOnlyEntity, ForeignKey, numericTransformer } from "../../../shared/entities/baseEntity";

/** Append-only stock history: what changed, and what was left afterwards. */
@Entity("inventory_transactions")
@Index(["householdId", "createdAt"])
@Index(["inventoryId", "createdAt"])
@Check(`"kind" IN ('initial','restock','purchase','use','adjust','flag_low','finish','remove')`)
export class InventoryTransaction extends AppendOnlyEntity {
  @Column({ name: "household_id", type: "uuid" })
  householdId: string;
  @ForeignKey("Household", "household_id", "CASCADE")
  household?: unknown;

  @Column({ name: "inventory_id", type: "uuid" })
  inventoryId: string;
  @ForeignKey("HouseholdInventory", "inventory_id", "CASCADE")
  inventory?: unknown;

  @Column({ type: "varchar", length: 12 })
  kind: string;

  @Column({ name: "quantity_change", type: "numeric", precision: 12, scale: 3, transformer: numericTransformer })
  quantityChange: number;

  @Column({ name: "quantity_after", type: "numeric", precision: 12, scale: 3, transformer: numericTransformer })
  quantityAfter: number;

  @Column({ type: "varchar", length: 12 })
  unit: string;

  @Column({ name: "status_after", type: "varchar", length: 12 })
  statusAfter: string;

  @Column({ name: "trip_item_id", type: "uuid", nullable: true })
  tripItemId: string | null;
  @ForeignKey("ShoppingTripItem", "trip_item_id", "SET NULL", true)
  tripItem?: unknown;

  @Column({ type: "varchar", length: 300, nullable: true })
  note: string | null;

  @Column({ name: "created_by", type: "uuid", nullable: true })
  createdBy: string | null;
}
