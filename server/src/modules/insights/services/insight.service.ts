import { can } from "../../../config/permissions";
import type { Actor } from "../../../shared/http/actor";
import { todayIn } from "../../../shared/utils/dates";
import { PriceService } from "../../prices/services/price.service";
import { combine, fromAttention, fromRegular, fromTogether, MIN_PURCHASES, MIN_TOGETHER } from "../domain/suggestionRules";
import type { ReportDTO, SuggestionsDTO } from "../dto/insight.dto";
import { ReportRepository } from "../repositories/report.repository";
import { SuggestionRepository } from "../repositories/suggestion.repository";
import type { ReportQuery } from "../validators/insight.schema";

const MAX_SUGGESTIONS = 20;
const daysAgo = (today: string, days: number) => new Date(Date.parse(today) - days * 86_400_000).toISOString().slice(0, 10);

export class InsightService {
  static Instance = new InsightService();
  private constructor(
    private readonly source = SuggestionRepository.Instance,
    private readonly reports = ReportRepository.Instance,
    private readonly prices = PriceService.Instance,
  ) {}

  async suggestions(actor: Actor, listId?: string): Promise<SuggestionsDTO> {
    const { householdId } = actor;
    const today = todayIn(actor.timeZone);
    const [attention, regular, together, priceIncreases, tripCount] = await Promise.all([
      this.source.attention(householdId, MAX_SUGGESTIONS),
      this.source.regular(householdId, MIN_PURCHASES, 100),
      listId ? this.source.together(householdId, listId, MIN_TOGETHER, 100) : [],
      can(actor, "price.read") ? this.prices.changes(actor, { since: daysAgo(today, 90), increasesOnly: true, limit: 5 }) : [],
      this.source.tripCount(householdId),
    ]);
    return { items: combine([attention.map(fromAttention), regular.map((r) => fromRegular(r, today)), together.map(fromTogether)], MAX_SUGGESTIONS), priceIncreases, tripCount };
  }

  frequentIngredients(actor: Actor) {
    return this.source.frequentIngredients(actor.householdId, 24);
  }

  async report(actor: Actor, query: ReportQuery): Promise<ReportDTO> {
    const f = { ...query, householdId: actor.householdId };
    const [totals, monthly, byCategory, frequentItems] = await Promise.all([this.reports.totals(f), this.reports.monthly(f), this.reports.byCategory(f), this.reports.frequentItems(f)]);
    const [expensiveItems, markets, finishedItems, priceIncreases] = await Promise.all([
      this.reports.expensiveItems(f),
      this.reports.markets(f),
      this.reports.finishedItems(f, actor.timeZone),
      this.prices.changes(actor, { since: query.from, increasesOnly: true, limit: 8 }),
    ]);
    const averagePerTrip = totals.trips ? Math.round((totals.spent / totals.trips) * 100) / 100 : 0;
    return { totals: { ...totals, averagePerTrip }, monthly, byCategory, frequentItems, expensiveItems, markets, finishedItems, priceIncreases };
  }
}
