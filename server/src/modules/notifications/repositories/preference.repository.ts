import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { PreferenceDTO } from "../dto/notification.dto";
import { NotificationPreference } from "../entities/notificationPreference.entity";

export class PreferenceRepository extends BaseRepository<NotificationPreference> {
  static Instance = new PreferenceRepository();
  private constructor() {
    super(NotificationPreference);
  }
  forUser(userId: string): Promise<PreferenceDTO[]> {
    return this.repo().find({ where: { userId }, select: { type: true, inApp: true, email: true }, take: 50 }) as Promise<PreferenceDTO[]>;
  }
  async save(userId: string, preferences: PreferenceDTO[]): Promise<void> {
    await this.repo().upsert(
      preferences.map((p) => ({ ...p, userId })),
      ["userId", "type"],
    );
  }
}
