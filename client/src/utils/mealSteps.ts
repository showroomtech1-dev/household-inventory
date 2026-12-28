import { z } from "zod"
import type { Meal } from "../types/meal.types"
import { asText, optionalCountField } from "./formSchemas"
import type { Picture } from "./photo"

export const MAX_STEPS = 40
/** Mirrors the steps in the backend createMealSchema. A step left completely blank is dropped when the meal is saved. */
export const stepsField = z
  .array(
    z
      .object({
        stepId: z.string().optional(),
        text: z.string().trim().max(600, "Use at most 600 characters"),
        minutes: optionalCountField(1, 1440),
        /** Undefined leaves the saved photo alone. Null means no photo. */
        photo: z.custom<Picture | null | undefined>(),
        savedPhoto: z.string().optional(),
      })
      .superRefine((s, ctx) => {
        if (!s.text && (s.minutes || s.photo || (s.photo === undefined && s.savedPhoto))) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Say what to do in this step", path: ["text"] })
      }),
  )
  .max(MAX_STEPS, `Use at most ${MAX_STEPS} steps`)
export type StepValues = z.input<typeof stepsField>[number]

export const newStep = (text = ""): StepValues => ({ text, minutes: "", photo: null })
export const stepValues = (meal: Meal | null): StepValues[] => (meal?.steps ?? []).map((s) => ({ stepId: s.id, text: s.text, minutes: asText(s.minutes), photo: undefined, savedPhoto: s.photo?.thumbnail }))

/** A method pasted from a message: one step a line, without the "1." or "-" it came with. Null for ordinary text. */
export function pastedSteps(text: string): string[] | null {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:step\s*\d+\s*[:.)-]?|\d+\s*[.):-](?!\d)|[-*•])\s*/i, "").trim())
    .filter(Boolean)
  return lines.length > 1 ? lines.map((l) => l.slice(0, 600)) : null
}
