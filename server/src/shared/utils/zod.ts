import { z } from "zod";
import { UNITS } from "../domain/units";

export const uuid = z.string().uuid("Not a valid id");
export const idParams = <K extends string>(...names: K[]) => z.object(Object.fromEntries(names.map((n) => [n, uuid])) as Record<K, typeof uuid>);
export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-12-20")
  .refine((d) => !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d), "That date doesn't exist");
export const isoDateTime = z.string().datetime({ offset: true, message: "Use an ISO date and time" });
export const trimmed = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, min === 1 ? "This is required" : `Use at least ${min} characters`)
    .max(max, `Use at most ${max} characters`);
export const note = (max = 500) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters`)
    .nullish()
    .transform((v) => (v === undefined ? undefined : v || null));
export const timeZone = z.string().refine((tz) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}, "Unknown time zone");
export const queryBool = z.enum(["true", "false"]).transform((v) => v === "true");
export const unit = z.enum(UNITS, { message: "Choose a unit" });
/** Three decimals at most, matching numeric(12,3). */
const decimals = (n: number) => Math.round(n * 1000) / 1000;
export const quantity = z.coerce.number({ message: "Enter a number" }).positive("Enter an amount above 0").max(1_000_000, "That amount is too large").transform(decimals);
export const stockQuantity = z.coerce.number({ message: "Enter a number" }).min(0, "Stock can't be below 0").max(1_000_000, "That amount is too large").transform(decimals);
export const money = z.coerce
  .number({ message: "Enter a price" })
  .min(0, "A price can't be negative")
  .max(1_000_000_000, "That price is too large")
  .transform((n) => Math.round(n * 100) / 100);
/** An item is named by catalogue id, or by name for something new. */
export const itemRef = { itemId: uuid.optional(), name: trimmed(1, 120).optional(), categoryId: uuid.nullish() };
export const hasItemRef = (v: { itemId?: string; name?: string }) => Boolean(v.itemId || v.name);
export const ITEM_REF_ERROR = { message: "Choose or name an item", path: ["name"] };

/** Base64 of a JPEG, checked by its first bytes. The app shrinks photos first, so both sizes fit the normal 1 MB body. */
const jpeg = (maxChars: number) =>
  z
    .string()
    .max(maxChars, "That photo is too large")
    .regex(/^\/9j\/[A-Za-z0-9+/]+={0,2}$/, "Send a JPEG photo")
    .transform((s) => Buffer.from(s, "base64"));
export const photo = z.object({ data: jpeg(900_000), thumbnail: jpeg(40_000) });
export type PhotoInput = z.infer<typeof photo>;
