import { addDays, addMonths } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import type { Repeat } from "../dto/notification.dto";

/** The next time a repeating reminder is due, at the same local clock time, skipping any occurrences already missed. */
export function nextOccurrence(from: Date, repeat: Repeat, timeZone: string, now: Date): Date | null {
  if (repeat === "none") return null;
  const local = toZonedTime(from, timeZone);
  for (let n = 1; ; n++) {
    const next = fromZonedTime(repeat === "monthly" ? addMonths(local, n) : addDays(local, n * (repeat === "weekly" ? 7 : 14)), timeZone);
    if (next > now) return next;
  }
}
