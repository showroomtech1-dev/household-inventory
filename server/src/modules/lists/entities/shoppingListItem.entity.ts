import { Check, Column, Entity, Index } from "typeorm";
import { BaseEntity, ForeignKey, numericTransformer } from "../../../shared/entities/baseEntity";

/** `quantity` is what is planned; `purchasedQuantity` is what was really bought. Household stock is a third, separate number. */
@Entity("shopping_list_items")
@Index("UQ_shopping_list_items_pending", ["listId", "itemId", "unit"], { unique: true, where: `"purchased_at" IS NULL AND "deleted_at" IS NULL` })
@Index("IDX_shopping_list_items_stale", ["createdAt"], { where: `"purchased_at" IS NULL AND "stale_notified_at" IS NULL AND "deleted_at" IS NULL` })
@Check(`"quantity" > 0`)
@Check(`"priority" IN ('low','normal','high')`)
@Check(`"source" IN ('manual','meal','inventory','suggestion','history')`)
@Check(`("purchased_at" IS NULL) = ("purchased_quantity" IS NULL)`)
export class ShoppingListItem extends BaseEntity {
  @Column({ name: "list_id", type: "uuid" })
  listId: string;
  @ForeignKey("ShoppingList", "list_id", "CASCADE")
  list?: unknown;

  @Column({ name: "item_id", type: "uuid" })
  itemId: string;
  @ForeignKey("Item", "item_id", "CASCADE")
  item?: unknown;

  @Column({ type: "numeric", precision: 12, scale: 3, transformer: numericTransformer })
  quantity: number;

  @Column({ type: "varchar", length: 12 })
  unit: string;

  @Column({ type: "varchar", length: 10, default: "normal" })
  priority: string;

  @Column({ type: "varchar", length: 12, default: "manual" })
  source: string;

  @Column({ type: "varchar", length: 300, nullable: true })
  note: string | null;

  @Column({ name: "purchased_at", type: "timestamptz", nullable: true })
  purchasedAt: Date | null;

  @Column({ name: "purchased_quantity", type: "numeric", precision: 12, scale: 3, nullable: true, transformer: numericTransformer })
  purchasedQuantity: number | null;

  @Column({ name: "purchased_unit", type: "varchar", length: 12, nullable: true })
  purchasedUnit: string | null;

  /** What was paid for the whole line. Null means no price was entered, never "free". */
  @Column({ name: "total_price", type: "numeric", precision: 14, scale: 2, nullable: true, transformer: numericTransformer })
  totalPrice: number | null;

  @Column({ name: "stale_notified_at", type: "timestamptz", nullable: true })
  staleNotifiedAt: Date | null;
}
