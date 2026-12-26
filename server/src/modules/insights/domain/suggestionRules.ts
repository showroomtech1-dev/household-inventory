import { describeQuantity } from "../../../shared/domain/units";
import { plural } from "../../../shared/domain/text";
import { daysBetween } from "../../../shared/utils/dates";
import type { AttentionRow, RegularRow, SuggestionDTO, TogetherRow } from "../dto/insight.dto";

/** Three separate shopping days are the least that can show a habit. */
export const MIN_PURCHASES = 3;
export const MIN_TOGETHER = 2;
const TOGETHER_SHARE = 0.6;
/** Suggest slightly before the usual gap is up. */
const EARLY = 0.9;
/** An item unbought for this many usual gaps is a habit that ended. */
const LAPSED = 4;

const base = (r: { itemId: string; name: string; categoryName: string | null }) => ({ itemId: r.itemId, name: r.name, categoryName: r.categoryName });

export function fromAttention(r: AttentionRow): SuggestionDTO {
  const when = r.days <= 0 ? "today" : r.days === 1 ? "yesterday" : `${r.days} days ago`;
  const reason = r.status === "finished" ? `Finished ${when} and not replaced yet` : `Running low: ${describeQuantity(r.stockQuantity, r.stockUnit)} left`;
  return { ...base(r), kind: r.status, reason, quantity: r.lastQuantity ?? 1, unit: r.lastUnit ?? r.stockUnit };
}

/** `dates` are the distinct shopping days, oldest first. Null when the usual gap hasn't passed or there is no pattern. */
export function fromRegular(r: RegularRow, today: string): SuggestionDTO | null {
  if (r.dates.length < MIN_PURCHASES) return null;
  const last = r.dates[r.dates.length - 1];
  const gap = daysBetween(r.dates[0], last) / (r.dates.length - 1);
  const since = daysBetween(last, today);
  if (since < gap * EARLY || since > gap * LAPSED) return null;
  return { ...base(r), kind: "due", reason: `You usually buy this every ${plural(Math.max(1, Math.round(gap)), "day")}; last bought ${plural(since, "day")} ago`, quantity: r.lastQuantity, unit: r.lastUnit };
}

export function fromTogether(r: TogetherRow): SuggestionDTO | null {
  if (r.together < MIN_TOGETHER || r.together / r.total < TOGETHER_SHARE) return null;
  return { ...base(r), kind: "together", reason: `Bought with ${r.withName} on ${r.together} of ${plural(r.total, "trip")}`, quantity: r.lastQuantity, unit: r.lastUnit };
}

/** Strongest reason first, each item once. */
export function combine(groups: (SuggestionDTO | null)[][], limit: number): SuggestionDTO[] {
  const seen = new Map<string, SuggestionDTO>();
  for (const s of groups.flat()) if (s && !seen.has(s.itemId)) seen.set(s.itemId, s);
  return [...seen.values()].slice(0, limit);
}
