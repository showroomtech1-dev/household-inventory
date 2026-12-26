import { AuthCodeRepository } from "../modules/accounts/repositories/authCode.repository";
import { InvitationRepository } from "../modules/accounts/repositories/invitation.repository";
import { SessionRepository } from "../modules/accounts/repositories/session.repository";
import { IdempotencyRepository } from "../modules/idempotency/repositories/idempotency.repository";
import { InventoryService } from "../modules/inventory/services/inventory.service";
import { ListService } from "../modules/lists/services/list.service";
import { EmailDeliveryService } from "../modules/notifications/services/emailDelivery.service";
import { ReminderService } from "../modules/notifications/services/reminder.service";
import { withJobLock } from "./jobLock";

/** Due reminders first, then the emails they queued. Every job is safe to run twice. */
export async function runFastTick(): Promise<void> {
  await withJobLock("dispatchReminders", () => ReminderService.Instance.dispatchDue());
  await withJobLock("deliverEmails", () => EmailDeliveryService.Instance.deliverPending());
}

export async function runSlowTick(): Promise<void> {
  await withJobLock("sweepStaleItems", () => ListService.Instance.sweepStale());
  await withJobLock("remindNotReplenished", () => InventoryService.Instance.remindNotReplenished());
  await withJobLock("purgeExpired", async () => {
    await IdempotencyRepository.Instance.purgeOld();
    await AuthCodeRepository.Instance.purgeOld();
    await SessionRepository.Instance.purgeOld();
    await InvitationRepository.Instance.purgeOld();
  });
}
