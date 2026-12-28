import { z } from "zod"
import { UNITS } from "./units"

/** Text inputs hold strings. These turn them into the numbers and nulls the API takes, with the same limits as server/src/shared/utils/zod.ts. */
const MAX_AMOUNT = 1_000_000
const MAX_MONEY = 1_000_000_000
/** Reads "1,500" and " 2.5 " as people type them. NaN when it isn't a number. */
export const toNumber = (value: string): number => (value.trim() === "" ? Number.NaN : Number(value.replaceAll(",", "").trim()))

function numeric(value: string, ctx: z.RefinementCtx, rules: { min: number; exclusive?: boolean; max: number; missing: string }): number {
  const n = toNumber(value)
  const fail = (message: string) => {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message })
    return z.NEVER
  }
  if (Number.isNaN(n)) return fail(value.trim() ? "Enter a number" : rules.missing)
  if (n < rules.min || (rules.exclusive && n === rules.min)) return fail(rules.exclusive ? "Enter an amount above 0" : "This can't be below 0")
  if (n > rules.max) return fail("That's too large")
  return n
}
export const amountField = z.string().transform((v, ctx) => numeric(v, ctx, { min: 0, exclusive: true, max: MAX_AMOUNT, missing: "Enter a number, like 1" }))
export const stockField = z.string().transform((v, ctx) => numeric(v, ctx, { min: 0, max: MAX_AMOUNT, missing: "Enter an amount" }))
export const optionalStockField = z.string().transform((v, ctx) => (v.trim() ? numeric(v, ctx, { min: 0, max: MAX_AMOUNT, missing: "" }) : null))
export const optionalMoneyField = z.string().transform((v, ctx) => (v.trim() ? numeric(v, ctx, { min: 0, max: MAX_MONEY, missing: "" }) : null))
function wholeNumber(value: string, ctx: z.RefinementCtx, min: number, max: number): number {
  const n = toNumber(value)
  if (Number.isInteger(n) && n >= min && n <= max) return n
  ctx.addIssue({ code: z.ZodIssueCode.custom, message: `A whole number from ${min} to ${max}` })
  return z.NEVER
}
export const countField = (min: number, max: number) => z.string().transform((v, ctx) => wholeNumber(v, ctx, min, max))
export const optionalCountField = (min: number, max: number) => z.string().transform((v, ctx) => (v.trim() ? wholeNumber(v, ctx, min, max) : null))
export const dayField = z.string().min(1, "Choose a date")
export const unitField = z.enum(UNITS, { message: "Choose a unit" })
export const noteField = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters`)
    .transform((v) => v || null)
export const nameField = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, min === 1 ? "This is required" : `Use at least ${min} characters`)
    .max(max, `Use at most ${max} characters`)
export const optionalId = z.string().transform((v) => v || null)
export const itemField = z.object({ itemId: z.string().optional(), name: z.string().trim().max(120, "Use at most 120 characters") }).refine((v) => Boolean(v.itemId || v.name), "Choose or name an item")
export type ItemValue = z.input<typeof itemField>
/** A number as the text an input should start with. */
export const asText = (n: number | null | undefined): string => (n === null || n === undefined ? "" : String(n))
