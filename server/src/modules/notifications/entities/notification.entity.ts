import { Column, Entity, Index } from "typeorm";
import { AppendOnlyEntity, ForeignKey } from "../../../shared/entities/baseEntity";

@Entity("notifications")
@Index("UQ_notifications_dedupe", ["userId", "dedupeKey"], { unique: true })
@Index(["userId", "householdId", "surfaceAt"])
export class Notification extends AppendOnlyEntity {
  @Column({ name: "user_id", type: "uuid" })
  userId: string;
  @ForeignKey("User", "user_id", "CASCADE")
  user?: unknown;

  @Column({ name: "household_id", type: "uuid" })
  householdId: string;
  @ForeignKey("Household", "household_id", "CASCADE")
  household?: unknown;

  @Column({ type: "varchar", length: 40 })
  type: string;

  @Column({ type: "varchar", length: 200 })
  title: string;

  @Column({ type: "varchar", length: 500 })
  body: string;

  @Column({ name: "link_path", type: "varchar", length: 200, nullable: true })
  linkPath: string | null;

  /** Item to offer "Add to list" for. */
  @Column({ name: "item_id", type: "uuid", nullable: true })
  itemId: string | null;
  @ForeignKey("Item", "item_id", "SET NULL", true)
  item?: unknown;

  /** The same stock event always produces the same key, so it can only be stored once. */
  @Column({ name: "dedupe_key", type: "varchar", length: 160 })
  dedupeKey: string;

  /** When it shows. Snoozing moves this into the future and marks it unread again. */
  @Column({ name: "surface_at", type: "timestamptz", default: () => "now()" })
  surfaceAt: Date;

  @Column({ name: "read_at", type: "timestamptz", nullable: true })
  readAt: Date | null;
}
