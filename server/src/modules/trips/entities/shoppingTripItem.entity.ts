import { Check, Column, Entity } from "typeorm";
import { AppendOnlyEntity, ForeignKey, numericTransformer } from "../../../shared/entities/baseEntity";

const amount = { type: "numeric", precision: 12, scale: 3, transformer: numericTransformer } as const;
const price = { type: "numeric", precision: 14, scale: 2, nullable: true, transformer: numericTransformer } as const;

/** One bought line. The original_* columns are written once; a correction changes only the current values and is logged. */
@Entity("shopping_trip_items")
@Check(`"quantity" > 0 AND "original_quantity" > 0`)
@Check(`"total_price" IS NULL OR "total_price" >= 0`)
export class ShoppingTripItem extends AppendOnlyEntity {
  @Column({ name: "trip_id", type: "uuid" })
  tripId: string;
  @ForeignKey("ShoppingTrip", "trip_id", "CASCADE")
  trip?: unknown;

  @Column({ name: "item_id", type: "uuid" })
  itemId: string;
  @ForeignKey("Item", "item_id", "CASCADE")
  item?: unknown;

  /** The item's name on the day. */
  @Column({ name: "item_name", type: "varchar", length: 120 })
  itemName: string;

  /** Optional: which kind it was, such as "long grain, foreign". */
  @Column({ type: "varchar", length: 300, nullable: true })
  description: string | null;

  @Column({ ...amount })
  quantity: number;
  @Column({ type: "varchar", length: 12 })
  unit: string;
  @Column({ name: "total_price", ...price })
  totalPrice: number | null;

  @Column({ name: "original_quantity", ...amount })
  originalQuantity: number;
  @Column({ name: "original_unit", type: "varchar", length: 12 })
  originalUnit: string;
  @Column({ name: "original_total_price", ...price })
  originalTotalPrice: number | null;

  @Column({ name: "corrected_at", type: "timestamptz", nullable: true })
  correctedAt: Date | null;

  /** Recorded by mistake: kept and shown struck through, but left out of totals and prices. */
  @Column({ name: "voided_at", type: "timestamptz", nullable: true })
  voidedAt: Date | null;

  /** Set only when the person confirms the item came home. Buying alone never changes household stock. */
  @Column({ name: "stocked_at", type: "timestamptz", nullable: true })
  stockedAt: Date | null;
}
