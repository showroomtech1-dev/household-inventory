import { compatible, convert, round3, type Unit } from "../../../shared/domain/units";
import type { Priority, Source } from "../dto/list.dto";

interface Line {
  quantity: number;
  unit: Unit;
  priority: Priority;
}
export type MergeDecision = { action: "add" } | { action: "skip" } | { action: "merge"; quantity: number; unit: Unit; priority: Priority };

const RANK: Record<Priority, number> = { low: 0, normal: 1, high: 2 };

/**
 * What to do when an item is already waiting on the list.
 * A stock alert or suggestion only says "you need this", so a second one changes nothing.
 * Meals and people ask for amounts, so those are added together when the units convert, and kept apart when they don't.
 */
export function mergeDecision(existing: Line[], incoming: Line, source: Source): { index: number; decision: MergeDecision } {
  if (existing.length && (source === "inventory" || source === "suggestion")) return { index: 0, decision: { action: "skip" } };
  const index = existing.findIndex((e) => compatible(e.unit, incoming.unit));
  if (index < 0) return { index, decision: { action: "add" } };
  const line = existing[index];
  return {
    index,
    decision: { action: "merge", quantity: round3(line.quantity + convert(incoming.quantity, incoming.unit, line.unit)!), unit: line.unit, priority: RANK[incoming.priority] > RANK[line.priority] ? incoming.priority : line.priority },
  };
}
