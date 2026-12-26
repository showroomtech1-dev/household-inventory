import { Column, Entity, JoinColumn, OneToOne } from "typeorm";
import { AppendOnlyEntity } from "../../../shared/entities/baseEntity";

/** An optional picture of a bought item, always a JPEG. Kept apart from the line so lists and totals never read it. A new photo is a new row. */
@Entity("shopping_trip_item_photos")
export class TripItemPhoto extends AppendOnlyEntity {
  @Column({ name: "trip_item_id", type: "uuid" })
  tripItemId: string;
  @OneToOne("ShoppingTripItem", { onDelete: "CASCADE", nullable: false })
  @JoinColumn({ name: "trip_item_id" })
  tripItem?: unknown;

  @Column({ type: "bytea" })
  data: Buffer;

  /** Small enough to send with the trip. */
  @Column({ type: "bytea" })
  thumbnail: Buffer;
}
