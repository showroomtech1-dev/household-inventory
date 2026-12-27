import { formatDistanceToNowStrict } from "date-fns"
import { formatInTimeZone, fromZonedTime } from "date-fns-tz"
import type { ISODateTime, ISODay } from "../types/api.types"

/** A calendar day has no time zone, so it is read and written as UTC to stop it slipping a day. */
export const formatDay = (day: ISODay, pattern = "d MMM yyyy"): string => formatInTimeZone(`${day}T00:00:00Z`, "UTC", pattern)
export const formatMonth = (month: string, pattern = "MMM"): string => formatDay(`${month.slice(0, 7)}-01`, pattern)
export const formatDate = (iso: ISODateTime, timeZone: string): string => formatInTimeZone(iso, timeZone, "d MMM yyyy")
export const formatDateTime = (iso: ISODateTime, timeZone: string): string => formatInTimeZone(iso, timeZone, "EEE d MMM, h:mm a")
export const formatTime = (iso: ISODateTime, timeZone: string): string => formatInTimeZone(iso, timeZone, "h:mm a")
export const relative = (iso: ISODateTime): string => {
  const near = Math.abs(Date.now() - Date.parse(iso)) < 60_000
  return near ? "just now" : formatDistanceToNowStrict(new Date(iso), { addSuffix: true })
}

export const toDay = (iso: ISODateTime, timeZone: string): ISODay => formatInTimeZone(iso, timeZone, "yyyy-MM-dd")
export const isPast = (iso: ISODateTime): boolean => Date.parse(iso) <= Date.now()
export const hoursFromNow = (hours: number): ISODateTime => new Date(Date.now() + hours * 3_600_000).toISOString()

export const todayIn = (timeZone: string): ISODay => formatInTimeZone(new Date(), timeZone, "yyyy-MM-dd")
export function shiftDays(day: ISODay, days: number): ISODay {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
export const daysAgo = (day: ISODay, timeZone: string): number => Math.round((Date.parse(todayIn(timeZone)) - Date.parse(day)) / 86_400_000)
export function relativeDay(day: ISODay, timeZone: string): string {
  const days = daysAgo(day, timeZone)
  if (days === 0) return "Today"
  if (days === 1) return "Yesterday"
  if (days === -1) return "Tomorrow"
  if (days > 1 && days < 14) return `${days} days ago`
  if (days < -1 && days > -14) return `In ${-days} days`
  return formatDay(day)
}

/** For datetime-local inputs, in the person's own time zone. */
export const toLocalInput = (iso: ISODateTime, timeZone: string): string => formatInTimeZone(iso, timeZone, "yyyy-MM-dd'T'HH:mm")
export const localInputToIso = (value: string, timeZone: string): ISODateTime => fromZonedTime(value, timeZone).toISOString()

export const browserTimeZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Lagos"
const COMMON_ZONES = [
  "Africa/Lagos",
  "Africa/Accra",
  "Africa/Nairobi",
  "Africa/Johannesburg",
  "Africa/Cairo",
  "Europe/London",
  "Europe/Paris",
  "Asia/Dubai",
  "America/New_York",
  "America/Toronto",
  "America/Chicago",
  "America/Los_Angeles",
  "UTC",
]
export const timeZoneOptions = (current: string): { value: string; label: string }[] => [...new Set([current, browserTimeZone(), ...COMMON_ZONES])].map((value) => ({ value, label: value.replaceAll("_", " ") }))
