import { can } from "../../../config/permissions";
import { logger } from "../../../infrastructure/logger/logger";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { noCredits } from "../domain/aiErrors";
import type { AiFeature } from "../domain/features";
import type { CreditSummaryDTO } from "../dto/ai.dto";
import { AiCreditRepository } from "../repositories/aiCredit.repository";
import type { GrantInput, ListAccountsQuery } from "../validators/ai.schema";
import type { PageParams } from "../../../shared/pagination/paginate";

export interface Charge {
  /** Takes what was really used. Call it after success only. Runs once and never throws. */
  settle(tokens: number): Promise<number>;
}

/** Tokens for the shared keys. A person's own key is never counted. */
export class AiCreditService {
  static Instance = new AiCreditService();
  constructor(private readonly credits = AiCreditRepository.Instance) {}

  private assertManager(actor: Actor): void {
    if (!can(actor, "ai.managecredits")) throw AppError.forbidden();
  }

  /** Null when nothing is being counted. Refuses before any money is spent when the balance is empty. */
  async charge(actor: Actor, feature: AiFeature): Promise<Charge | null> {
    if (!(await this.credits.isMetered())) return null;
    if ((await this.credits.balance(actor.id)) <= 0) throw noCredits();
    let settled: Promise<number> | null = null;
    return {
      settle: (tokens) =>
        (settled ??= this.credits.spend(actor.id, tokens, feature).catch((err: unknown) => {
          logger.error({ err, userId: actor.id, tokens }, "AI tokens could not be taken");
          return 0;
        })),
    };
  }

  /** Null when counting is off. */
  async balanceFor(actor: Actor): Promise<{ balance: number } | null> {
    return (await this.credits.isMetered()) ? { balance: await this.credits.balance(actor.id) } : null;
  }

  history(actor: Actor, page: PageParams) {
    return this.credits.history(actor.id, page);
  }
  /** Hides the history from the person. The record, and the balance, stay as they are. */
  async clearHistory(actor: Actor, dryRun: boolean): Promise<{ count: number }> {
    const count = await this.credits.countVisible(actor.id);
    if (!dryRun && count) await this.credits.hideHistory(actor.id);
    return { count };
  }

  async summary(actor: Actor): Promise<CreditSummaryDTO> {
    this.assertManager(actor);
    return this.credits.summary();
  }
  async accounts(actor: Actor, query: ListAccountsQuery) {
    this.assertManager(actor);
    return this.credits.accounts(query.search, query);
  }
  async setMetered(actor: Actor, metered: boolean): Promise<void> {
    this.assertManager(actor);
    await this.credits.setMetered(metered, actor.id);
    logger.info({ actorId: actor.id, metered }, "AI token counting switched");
  }
  async grant(actor: Actor, input: GrantInput): Promise<{ balance: number }> {
    this.assertManager(actor);
    if (!(await this.credits.personExists(input.userId))) throw AppError.notFound("Person not found");
    const balance = await this.credits.grant(input.userId, input.tokens, input.note ?? null, actor.id);
    if (balance === null) throw AppError.unprocessable("They don't have that many tokens to take back", [{ field: "tokens", message: "They don't have that many tokens" }]);
    logger.info({ actorId: actor.id, userId: input.userId, tokens: input.tokens }, "AI tokens granted");
    return { balance };
  }
}
