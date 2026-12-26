import type { PageParams, Paginated } from "../../../shared/pagination/paginate";
import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { NotificationDTO, NotificationView, NotifyInput } from "../dto/notification.dto";
import { Notification } from "../entities/notification.entity";

const VIEW: Record<NotificationView, string> = {
  all: `surface_at <= now()`,
  unread: `surface_at <= now() AND read_at IS NULL`,
  snoozed: `surface_at > now()`,
};

export class NotificationRepository extends BaseRepository<Notification> {
  static Instance = new NotificationRepository();
  private constructor() {
    super(Notification);
  }

  /**
   * Stores one notification per recipient who wants it, and queues the emails they asked for, in one statement.
   * UQ_notifications_dedupe turns a repeat of the same event into a no-op.
   */
  async insert(n: NotifyInput, emailByDefault: boolean, emailEnabled: boolean, tx: Tx): Promise<void> {
    await this.sql(
      `WITH added AS (
         INSERT INTO notifications (user_id, household_id, type, title, body, link_path, item_id, dedupe_key)
         SELECT u.id, $1::uuid, $3::varchar, $4::varchar, $5::varchar, $6::varchar, $7::uuid, $8::varchar FROM users u
           LEFT JOIN notification_preferences p ON p.user_id = u.id AND p.type = $3::varchar
          WHERE (u.sample_household_id = $1::uuid OR EXISTS (SELECT 1 FROM household_members m WHERE m.user_id = u.id AND m.household_id = $1::uuid)) AND ($2::uuid IS NULL OR u.id = $2::uuid) AND u.deleted_at IS NULL AND COALESCE(p.in_app, true)
         ON CONFLICT (user_id, dedupe_key) DO NOTHING RETURNING id, user_id)
       INSERT INTO notification_deliveries (notification_id)
       SELECT a.id FROM added a JOIN households h ON h.id = $1::uuid AND NOT h.is_sample
         LEFT JOIN notification_preferences p ON p.user_id = a.user_id AND p.type = $3::varchar
        WHERE $10::boolean AND COALESCE(p.email, $9::boolean)`,
      [n.householdId, n.userId ?? null, n.type, n.title.slice(0, 200), n.body.slice(0, 500), n.linkPath ?? null, n.itemId ?? null, n.dedupeKey, emailByDefault, emailEnabled],
      tx,
    );
  }

  /** notifications(user_id, household_id, surface_at) */
  list(userId: string, householdId: string, view: NotificationView, page: PageParams): Promise<Paginated<NotificationDTO>> {
    const where = `user_id = $1 AND household_id = $2 AND ${VIEW[view]}`;
    return this.page(
      `SELECT id, type, title, body, link_path AS "linkPath", item_id AS "itemId", surface_at AS "surfaceAt", read_at AS "readAt", created_at AS "createdAt"
         FROM notifications WHERE ${where} ORDER BY surface_at ${view === "snoozed" ? "ASC" : "DESC"}, id`,
      `SELECT count(*)::int AS n FROM notifications WHERE ${where}`,
      [userId, householdId],
      page,
    );
  }

  async unreadCount(userId: string, householdId: string): Promise<number> {
    const [row] = await this.sql<{ n: number }>(`SELECT count(*)::int AS n FROM notifications WHERE user_id = $1 AND household_id = $2 AND ${VIEW.unread}`, [userId, householdId]);
    return row.n;
  }

  async setRead(id: string, userId: string, read: boolean): Promise<boolean> {
    return (await this.repo().update({ id, userId }, { readAt: read ? new Date() : null })).affected === 1;
  }

  async markAllRead(userId: string, householdId: string): Promise<void> {
    await this.sql(`UPDATE notifications SET read_at = now() WHERE user_id = $1 AND household_id = $2 AND ${VIEW.unread}`, [userId, householdId]);
  }

  async snooze(id: string, userId: string, until: Date): Promise<boolean> {
    return (await this.repo().update({ id, userId }, { surfaceAt: until, readAt: null })).affected === 1;
  }
}
