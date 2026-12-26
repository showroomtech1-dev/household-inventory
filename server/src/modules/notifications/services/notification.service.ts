import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import type { Tx } from "../../../shared/repositories/transaction";
import { MailerService } from "../../../shared/services/mailer.service";
import { EMAIL_ON_BY_DEFAULT, NOTIFICATION_TYPES, type NotifyInput, type PreferenceDTO } from "../dto/notification.dto";
import { NotificationRepository } from "../repositories/notification.repository";
import { PreferenceRepository } from "../repositories/preference.repository";
import type { ListNotificationsQuery } from "../validators/notification.schema";

export class NotificationService {
  static Instance = new NotificationService();
  private constructor(
    private readonly notifications = NotificationRepository.Instance,
    private readonly preferences = PreferenceRepository.Instance,
    private readonly mailer = MailerService.Instance,
  ) {}

  /** Call inside the transaction of the change that caused it: a rolled-back change never notifies anyone. */
  notify(input: NotifyInput, tx: Tx): Promise<void> {
    return this.notifications.insert(input, EMAIL_ON_BY_DEFAULT.includes(input.type), this.mailer.enabled, tx);
  }

  list(actor: Actor, query: ListNotificationsQuery) {
    return this.notifications.list(actor.id, actor.householdId, query.view, query);
  }

  async unreadCount(actor: Actor): Promise<{ count: number }> {
    return { count: await this.notifications.unreadCount(actor.id, actor.householdId) };
  }

  async setRead(actor: Actor, id: string, read: boolean): Promise<void> {
    if (!(await this.notifications.setRead(id, actor.id, read))) throw AppError.notFound("Notification not found");
  }

  markAllRead(actor: Actor): Promise<void> {
    return this.notifications.markAllRead(actor.id, actor.householdId);
  }

  async snooze(actor: Actor, id: string, until: string): Promise<void> {
    if (!(await this.notifications.snooze(id, actor.id, new Date(until)))) throw AppError.notFound("Notification not found");
  }

  async getPreferences(actor: Actor): Promise<PreferenceDTO[]> {
    const saved = new Map((await this.preferences.forUser(actor.id)).map((p) => [p.type, p]));
    return NOTIFICATION_TYPES.map((type) => saved.get(type) ?? { type, inApp: true, email: EMAIL_ON_BY_DEFAULT.includes(type) });
  }

  /** Email is a copy of the in-app notification, so switching the app one off switches email off too. */
  async savePreferences(actor: Actor, preferences: PreferenceDTO[]): Promise<PreferenceDTO[]> {
    const unique = new Map(preferences.map((p) => [p.type, { ...p, email: p.inApp && p.email }]));
    await this.preferences.save(actor.id, [...unique.values()]);
    return this.getPreferences(actor);
  }
}
