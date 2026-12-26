import { Check, Column, Entity, Index } from "typeorm";
import { AppendOnlyEntity, ForeignKey, numericTransformer } from "../../../shared/entities/baseEntity";

/** Work paid for at the market, such as grinding. It counts in what the trip cost, never in item prices or household stock. */
@Entity("shopping_trip_services")
@Check(`"total_price" IS NULL OR "total_price" >= 0`)
export class TripServiceCharge extends AppendOnlyEntity {
  @Column({ name: "trip_id", type: "uuid" })
  tripId: string;
  @ForeignKey("ShoppingTrip", "trip_id", "CASCADE")
  trip?: unknown;

  @Column({ type: "varchar", length: 60 })
  name: string;

  /** Anything worth noting, such as how the price splits between its items. */
  @Column({ type: "varchar", length: 300, nullable: true })
  description: string | null;

  /** One price for all its items together. Null means no price was entered, never "free". */
  @Column({ name: "total_price", type: "numeric", precision: 14, scale: 2, nullable: true, transformer: numericTransformer })
  totalPrice: number | null;

  @Column({ name: "created_by", type: "uuid", nullable: true })
  createdBy: string | null;
}

/** Which bought items the work was done on. */
@Entity("shopping_trip_service_items")
@Index("UQ_shopping_trip_service_items", ["serviceId", "tripItemId"], { unique: true })
export class TripServiceItem extends AppendOnlyEntity {
  @Column({ name: "service_id", type: "uuid" })
  serviceId: string;
  @ForeignKey("TripServiceCharge", "service_id", "CASCADE")
  service?: unknown;

  @Column({ name: "trip_item_id", type: "uuid" })
  tripItemId: string;
  @ForeignKey("ShoppingTripItem", "trip_item_id", "CASCADE")
  tripItem?: unknown;
}
