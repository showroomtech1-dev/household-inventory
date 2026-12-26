import type { PageParams, Paginated } from "../../../shared/pagination/paginate";
import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { ReminderDTO, Repeat } from "../dto/notification.dto";
import { ShoppingReminder } from "../entities/shoppingReminder.entity";

export interface DueReminder {
  id: string;
  householdId: string;
  userId: string;
  title: string;
  remindAt: Date;
  repeat: Repeat;
  shoppingListId: string | null;
  timeZone: string;
}

export class ReminderRepository extends BaseRepository<ShoppingReminder> {
  static Instance = new ReminderRepository();
  private constructor() {
    super(ShoppingReminder);
  }

  list(userId: string, householdId: string, status: "pending" | "done", page: PageParams): Promise<Paginated<ReminderDTO>> {
    const where = `r.user_id = $1 AND r.household_id = $2 AND r.status = $3 AND r.deleted_at IS NULL`;
    return this.page(
      `SELECT r.id, r.title, r.remind_at AS "remindAt", r.repeat, r.status, l.id AS "shoppingListId", l.name AS "shoppingListName"
         FROM shopping_reminders r LEFT JOIN shopping_lists l ON l.id = r.shopping_list_id AND l.deleted_at IS NULL
        WHERE ${where} ORDER BY r.remind_at ${status === "pending" ? "ASC" : "DESC"}, r.id`,
      `SELECT count(*)::int AS n FROM shopping_reminders r WHERE ${where}`,
      [userId, householdId, status],
      page,
    );
  }

  createReminder(data: Partial<ShoppingReminder>, tx?: Tx): Promise<{ id: string }> {
    return this.create(data, tx);
  }

  async updateOwn(id: string, userId: string, householdId: string, data: Partial<Pick<ShoppingReminder, "title" | "remindAt" | "repeat" | "shoppingListId" | "status">>): Promise<boolean> {
    return (await this.repo().update({ id, userId, householdId }, data)).affected === 1;
  }

  async removeOwn(id: string, userId: string, householdId: string): Promise<boolean> {
    return (await this.repo().softDelete({ id, userId, householdId })).affected === 1;
  }

  /** IDX_shopping_reminders_due. Locked, so an edit made at the same moment waits its turn. */
  due(limit: number, tx: Tx): Promise<DueReminder[]> {
    return this.sql(
      `SELECT r.id, r.household_id AS "householdId", r.user_id AS "userId", r.title, r.remind_at AS "remindAt", r.repeat, r.shopping_list_id AS "shoppingListId", u.time_zone AS "timeZone"
         FROM shopping_reminders r JOIN users u ON u.id = r.user_id
        WHERE r.status = 'pending' AND r.deleted_at IS NULL AND r.remind_at <= now() ORDER BY r.remind_at LIMIT $1 FOR UPDATE OF r SKIP LOCKED`,
      [limit],
      tx,
    );
  }

  advance(id: string, next: Date | null, tx: Tx): Promise<void> {
    return this.update(id, next ? { remindAt: next } : { status: "done" }, tx);
  }
}
