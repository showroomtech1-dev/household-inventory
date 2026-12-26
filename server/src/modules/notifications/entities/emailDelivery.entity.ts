import { Check, Column, Entity, Index } from "typeorm";
import { AppendOnlyEntity, ForeignKey } from "../../../shared/entities/baseEntity";

/** Email outbox: queued with the notification, sent by a job. */
@Entity("notification_deliveries")
@Index("IDX_notification_deliveries_due", ["nextAttemptAt"], { where: `"status" = 'pending'` })
@Check(`"status" IN ('pending','sent','failed','cancelled')`)
export class EmailDelivery extends AppendOnlyEntity {
  @Column({ name: "notification_id", type: "uuid" })
  notificationId: string;
  @ForeignKey("Notification", "notification_id", "CASCADE")
  notification?: unknown;

  @Column({ type: "varchar", length: 10, default: "pending" })
  status: string;

  @Column({ type: "smallint", default: 0 })
  attempts: number;

  @Column({ name: "next_attempt_at", type: "timestamptz", default: () => "now()" })
  nextAttemptAt: Date;

  @Column({ name: "sent_at", type: "timestamptz", nullable: true })
  sentAt: Date | null;

  @Column({ name: "last_error", type: "varchar", length: 300, nullable: true })
  lastError: string | null;
}
