import { can } from "../../../config/permissions";
import { logger } from "../../../infrastructure/logger/logger";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import type { AiKeyScope } from "../domain/features";
import type { KeyUsageDTO, UsageEntry, UsageReportDTO } from "../dto/ai.dto";
import { AiUsageRepository } from "../repositories/aiUsage.repository";
import { AiCredentialService } from "./aiCredential.service";

const MAX_LOOK_BACK_MS = 2 * 86_400_000;

export class AiUsageService {
  static Instance = new AiUsageService();
  constructor(
    private readonly usage = AiUsageRepository.Instance,
    private readonly credentials = AiCredentialService.Instance,
  ) {}

  /** Bookkeeping never fails the request it describes. */
  async record(entry: UsageEntry): Promise<void> {
    await this.usage.record(entry).catch((err: unknown) => logger.error({ err, feature: entry.feature }, "AI usage could not be logged"));
  }

  /** `since` is midnight where the person is. */
  async today(actor: Actor, scope: AiKeyScope, since: Date): Promise<KeyUsageDTO[]> {
    const ids = (await this.credentials.list(actor, scope)).map((k) => k.id);
    return ids.length ? this.usage.perKey(ids, new Date(Math.max(since.getTime(), Date.now() - MAX_LOOK_BACK_MS))) : [];
  }

  async report(actor: Actor, days: number): Promise<UsageReportDTO> {
    if (!can(actor, "ai.managekeys")) throw AppError.forbidden();
    return this.usage.platformReport(days);
  }
}
