import { Column, Entity, Index } from "typeorm";
import { AppendOnlyEntity, ForeignKey } from "../../../shared/entities/baseEntity";

@Entity("notification_preferences")
@Index("UQ_notification_preferences", ["userId", "type"], { unique: true })
export class NotificationPreference extends AppendOnlyEntity {
  @Column({ name: "user_id", type: "uuid" })
  userId: string;
  @ForeignKey("User", "user_id", "CASCADE")
  user?: unknown;

  @Column({ type: "varchar", length: 40 })
  type: string;

  @Column({ name: "in_app", type: "boolean", default: true })
  inApp: boolean;

  @Column({ type: "boolean", default: false })
  email: boolean;
}
