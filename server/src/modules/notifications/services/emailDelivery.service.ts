import { EMAIL_OUTBOX } from "../../../config/constants";
import { env } from "../../../config/env";
import { MailerService } from "../../../shared/services/mailer.service";
import { canReceiveEmail, notificationEmail, retryDelayMinutes } from "../domain/notificationEmail";
import { type DueEmail, EmailDeliveryRepository } from "../repositories/emailDelivery.repository";

/** Sends the outbox. Each email commits on its own, so one bad address never blocks the rest. */
export class EmailDeliveryService {
  static Instance = new EmailDeliveryService();
  private constructor(
    private readonly deliveries = EmailDeliveryRepository.Instance,
    private readonly mailer = MailerService.Instance,
  ) {}

  private cancelReason(d: DueEmail): string | null {
    if (d.disabled) return "Account is disabled";
    if (d.read) return "Already read in the app";
    if (d.tooOld) return "Too old to be useful";
    return canReceiveEmail(d.email) ? null : "Address cannot receive email";
  }

  async deliverPending(): Promise<{ sent: number; failed: number; cancelled: number }> {
    const result = { sent: 0, failed: 0, cancelled: 0 };
    if (!this.mailer.enabled) return result;
    for (const d of await this.deliveries.due(EMAIL_OUTBOX.maxPerTick, EMAIL_OUTBOX.maxAgeHours)) {
      const reason = this.cancelReason(d);
      if (reason) {
        await this.deliveries.finish(d.id, "cancelled", reason);
        result.cancelled++;
        continue;
      }
      try {
        await this.mailer.send({ to: d.email, ...notificationEmail(d, env.clientUrl) });
        await this.deliveries.finish(d.id, "sent");
        result.sent++;
      } catch (err) {
        const message = err instanceof Error ? err.message : "failed";
        const attempts = d.attempts + 1;
        if (attempts >= EMAIL_OUTBOX.maxAttempts) await this.deliveries.finish(d.id, "failed", message);
        else await this.deliveries.retry(d.id, attempts, new Date(Date.now() + retryDelayMinutes(attempts) * 60_000), message);
        result.failed++;
      }
    }
    return result;
  }
}
