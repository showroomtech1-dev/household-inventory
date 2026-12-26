import { Column, Entity } from "typeorm";
import { AppendOnlyEntity, ForeignKey } from "../../../shared/entities/baseEntity";

/** Append-only record of every correction. `tripItemId` null = the trip itself (market, date, notes). */
@Entity("shopping_trip_corrections")
export class TripCorrection extends AppendOnlyEntity {
  @Column({ name: "trip_id", type: "uuid" })
  tripId: string;
  @ForeignKey("ShoppingTrip", "trip_id", "CASCADE")
  trip?: unknown;

  @Column({ name: "trip_item_id", type: "uuid", nullable: true })
  tripItemId: string | null;
  @ForeignKey("ShoppingTripItem", "trip_item_id", "CASCADE", true)
  tripItem?: unknown;

  @Column({ type: "jsonb" })
  before: Record<string, unknown>;

  @Column({ type: "jsonb" })
  after: Record<string, unknown>;

  @Column({ type: "varchar", length: 300, nullable: true })
  reason: string | null;

  @Column({ name: "created_by", type: "uuid", nullable: true })
  createdBy: string | null;
}
