import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction } from "../../../shared/repositories/transaction";
import { ListRepository } from "../../lists/repositories/list.repository";
import { nextOccurrence } from "../domain/repeat";
import { ReminderRepository } from "../repositories/reminder.repository";
import type { ListRemindersQuery, ReminderInput } from "../validators/notification.schema";
import { NotificationService } from "./notification.service";

export class ReminderService {
  static Instance = new ReminderService();
  private constructor(
    private readonly reminders = ReminderRepository.Instance,
    private readonly lists = ListRepository.Instance,
    private readonly notifications = NotificationService.Instance,
  ) {}

  list(actor: Actor, query: ListRemindersQuery) {
    return this.reminders.list(actor.id, actor.householdId, query.status, query);
  }

  private async values(actor: Actor, input: ReminderInput) {
    if (input.shoppingListId && !(await this.lists.findInHousehold(input.shoppingListId, actor.householdId))) throw AppError.notFound("Shopping list not found");
    return { title: input.title, remindAt: new Date(input.remindAt), repeat: input.repeat, shoppingListId: input.shoppingListId ?? null };
  }

  async create(actor: Actor, input: ReminderInput): Promise<{ id: string }> {
    const { id } = await this.reminders.createReminder({ ...(await this.values(actor, input)), userId: actor.id, householdId: actor.householdId });
    return { id };
  }

  /** Editing a finished reminder schedules it again. */
  async update(actor: Actor, id: string, input: ReminderInput): Promise<void> {
    if (!(await this.reminders.updateOwn(id, actor.id, actor.householdId, { ...(await this.values(actor, input)), status: "pending" }))) throw AppError.notFound("Reminder not found");
  }

  async remove(actor: Actor, id: string): Promise<void> {
    if (!(await this.reminders.removeOwn(id, actor.id, actor.householdId))) throw AppError.notFound("Reminder not found");
  }

  /** Job. Notifying and moving the reminder on commit together, so each due time fires exactly once. */
  async dispatchDue(now = new Date()): Promise<{ fired: number }> {
    return runInTransaction(async (tx) => {
      const due = await this.reminders.due(100, tx);
      for (const r of due) {
        await this.notifications.notify(
          {
            householdId: r.householdId,
            userId: r.userId,
            type: "reminder.due",
            title: r.title,
            body: r.shoppingListId ? "Your shopping list is ready when you are." : "This is the reminder you set.",
            linkPath: r.shoppingListId ? `/lists/${r.shoppingListId}` : "/lists",
            dedupeKey: `reminder.due:${r.id}:${r.remindAt.getTime()}`,
          },
          tx,
        );
        await this.reminders.advance(r.id, nextOccurrence(r.remindAt, r.repeat, r.timeZone, now), tx);
      }
      return { fired: due.length };
    });
  }
}
