import { formatInTimeZone } from "date-fns-tz";

/** Today's date where the person is, never the server's (Backend Guide §27.4). */
export const todayIn = (timeZone: string, now = new Date()): string => formatInTimeZone(now, timeZone, "yyyy-MM-dd");
export const daysBetween = (from: string, to: string): number => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
