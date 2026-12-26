import { Check, Column, Entity, Index } from "typeorm";
import { AppendOnlyEntity, ForeignKey, numericTransformer } from "../../../shared/entities/baseEntity";

/** One real price per bought line. Never edited: a correction supersedes the row and adds a new one. */
@Entity("price_history")
@Index("IDX_price_history_item", ["householdId", "itemId", "baseUnit", "purchasedOn"], { where: `"superseded_at" IS NULL` })
@Index("UQ_price_history_live_line", ["tripItemId"], { unique: true, where: `"superseded_at" IS NULL` })
@Check(`"quantity" > 0 AND "total_price" >= 0`)
export class PriceHistory extends AppendOnlyEntity {
  @Column({ name: "household_id", type: "uuid" })
  householdId: string;
  @ForeignKey("Household", "household_id", "CASCADE")
  household?: unknown;

  @Column({ name: "item_id", type: "uuid" })
  itemId: string;
  @ForeignKey("Item", "item_id", "CASCADE")
  item?: unknown;

  @Column({ name: "market_id", type: "uuid" })
  marketId: string;
  @ForeignKey("Market", "market_id")
  market?: unknown;

  @Column({ name: "trip_item_id", type: "uuid" })
  tripItemId: string;
  @ForeignKey("ShoppingTripItem", "trip_item_id", "CASCADE")
  tripItem?: unknown;

  @Column({ name: "purchased_on", type: "date" })
  purchasedOn: string;

  @Column({ type: "numeric", precision: 12, scale: 3, transformer: numericTransformer })
  quantity: number;

  @Column({ type: "varchar", length: 12 })
  unit: string;

  @Column({ name: "total_price", type: "numeric", precision: 14, scale: 2, transformer: numericTransformer })
  totalPrice: number;

  /** Prices are only compared within one base unit: g → kg, ml → litre, dozen → piece. */
  @Column({ name: "base_unit", type: "varchar", length: 12 })
  baseUnit: string;

  @Column({ name: "base_unit_price", type: "numeric", precision: 16, scale: 4, transformer: numericTransformer })
  baseUnitPrice: number;

  /** When it was first recorded; carried over by corrections so same-day order never changes. */
  @Column({ name: "recorded_at", type: "timestamptz", default: () => "now()" })
  recordedAt: Date;

  @Column({ name: "superseded_at", type: "timestamptz", nullable: true })
  supersededAt: Date | null;
}
