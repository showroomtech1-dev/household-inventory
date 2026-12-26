import { BaseRepository } from "../../../shared/repositories/baseRepository";
import { EmailDelivery } from "../entities/emailDelivery.entity";

export interface DueEmail {
  id: string;
  attempts: number;
  email: string;
  title: string;
  body: string;
  linkPath: string | null;
  read: boolean;
  tooOld: boolean;
  disabled: boolean;
}

export class EmailDeliveryRepository extends BaseRepository<EmailDelivery> {
  static Instance = new EmailDeliveryRepository();
  private constructor() {
    super(EmailDelivery);
  }

  due(limit: number, maxAgeHours: number): Promise<DueEmail[]> {
    return this.sql(
      `SELECT d.id, d.attempts, u.email, n.title, n.body, n.link_path AS "linkPath", n.read_at IS NOT NULL AS read,
              d.created_at < now() - make_interval(hours => $2) AS "tooOld", (u.status <> 'active' OR u.deleted_at IS NOT NULL) AS disabled
         FROM notification_deliveries d JOIN notifications n ON n.id = d.notification_id JOIN users u ON u.id = n.user_id
        WHERE d.status = 'pending' AND d.next_attempt_at <= now() ORDER BY d.next_attempt_at LIMIT $1`,
      [limit, maxAgeHours],
    );
  }

  finish(id: string, status: "sent" | "failed" | "cancelled", note: string | null = null): Promise<void> {
    return this.update(id, { status, lastError: note?.slice(0, 300) ?? null, sentAt: status === "sent" ? new Date() : null });
  }

  retry(id: string, attempts: number, nextAttemptAt: Date, error: string): Promise<void> {
    return this.update(id, { attempts, nextAttemptAt, lastError: error.slice(0, 300) });
  }
}
