import { Check, Column, Entity, JoinColumn, OneToOne } from "typeorm";
import { AppendOnlyEntity } from "../../../shared/entities/baseEntity";

/** What the household thought of a bought item. One per line; changing it replaces the row. */
@Entity("shopping_trip_item_reviews")
@Check(`"rating" IN ('good', 'okay', 'bad')`)
export class TripItemReview extends AppendOnlyEntity {
  @Column({ name: "trip_item_id", type: "uuid" })
  tripItemId: string;
  @OneToOne("ShoppingTripItem", { onDelete: "CASCADE", nullable: false })
  @JoinColumn({ name: "trip_item_id" })
  tripItem?: unknown;

  @Column({ type: "varchar", length: 8 })
  rating: string;

  @Column({ type: "varchar", length: 300, nullable: true })
  note: string | null;

  @Column({ name: "created_by", type: "uuid", nullable: true })
  createdBy: string | null;
}
