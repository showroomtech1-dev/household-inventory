import { z } from "zod";
import { paginationQuery } from "../../../shared/pagination/paginate";
import { idParams, isoDate, note, quantity, trimmed, unit, uuid } from "../../../shared/utils/zod";
import { FOOD_VIEWS } from "../domain/views";

const MAX_PORTIONS = 200;
const portions = z.coerce.number({ message: "Enter a number" }).int("Use a whole number").min(1, "At least 1").max(MAX_PORTIONS, `At most ${MAX_PORTIONS}`);
/** Read half a day ahead of UTC, so nobody east of Greenwich is told that today is in the future. */
const cookedOn = isoDate.refine((d) => Date.parse(d) <= Date.now() + 14 * 3_600_000, "The date can't be in the future");
const use = z.object({ itemId: uuid, quantity, unit });

export const listFoodSchema = z.object({ query: z.object({ ...paginationQuery, view: z.enum(FOOD_VIEWS).default("left") }) });
export const foodIdSchema = z.object({ params: idParams("id") });
export const ingredientUsesSchema = z.object({ params: idParams("id"), query: z.object({ portions: portions.optional() }) });
export const cookSchema = z.object({
  body: z
    .object({
      mealId: uuid.optional(),
      name: trimmed(2, 120).optional(),
      portions,
      cookedOn,
      note: note(300),
      /** What the person agreed to take out of household stock. */
      uses: z
        .array(use)
        .max(60)
        .refine((u) => new Set(u.map((x) => x.itemId)).size === u.length, "Each item can be used once")
        .default([]),
    })
    .refine((v) => Boolean(v.mealId || v.name), { message: "Say what you cooked", path: ["name"] }),
});
export const eatSchema = z.object({ params: idParams("id"), body: z.object({ portions: portions.default(1) }) });
export const flagFoodSchema = z.object({ params: idParams("id"), body: z.object({ status: z.enum(["running_low", "finished"]) }) });
export const correctFoodSchema = z.object({
  params: idParams("id"),
  body: z
    .object({ portions, portionsLeft: z.coerce.number({ message: "Enter a number" }).int("Use a whole number").min(0, "This can't be below 0").max(MAX_PORTIONS), cookedOn, note: note(300) })
    .refine((v) => v.portionsLeft <= v.portions, { message: "This can't be more than you cooked", path: ["portionsLeft"] }),
});

export type ListFoodQuery = z.infer<typeof listFoodSchema>["query"];
export type CookInput = z.infer<typeof cookSchema>["body"];
export type CorrectFoodInput = z.infer<typeof correctFoodSchema>["body"];
