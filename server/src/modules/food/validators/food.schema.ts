import { z } from "zod";
import { paginationQuery } from "../../../shared/pagination/paginate";
import { hasItemRef, idParams, isoDate, ITEM_REF_ERROR, itemRef, note, quantity, trimmed, unit, uuid } from "../../../shared/utils/zod";
import { FOOD_VIEWS } from "../domain/views";

const MAX_PORTIONS = 200;
const portions = z.coerce.number({ message: "Enter a number" }).int("Use a whole number").min(1, "At least 1").max(MAX_PORTIONS, `At most ${MAX_PORTIONS}`);
/** Read half a day ahead of UTC, so nobody east of Greenwich is told that today is in the future. */
const cookedOn = isoDate.refine((d) => Date.parse(d) <= Date.now() + 14 * 3_600_000, "The date can't be in the future");
/** What went into the pot. */
const uses = z.array(z.object({ ...itemRef, quantity, unit }).refine(hasItemRef, ITEM_REF_ERROR)).max(60, "Use at most 60 ingredients");

export const listFoodSchema = z.object({ query: z.object({ ...paginationQuery, view: z.enum(FOOD_VIEWS).default("left") }) });
export const foodIdSchema = z.object({ params: idParams("id") });
export const recipeSchema = z.object({ params: idParams("id"), query: z.object({ portions: portions.optional() }) });
export const cookSchema = z.object({
  body: z
    .object({
      mealId: uuid.optional(),
      name: trimmed(2, 120).optional(),
      portions,
      cookedOn,
      note: note(300),
      uses: uses.default([]),
      /** Take them out of household stock as well, where they are kept in a unit that converts. */
      takeFromStock: z.boolean().default(true),
    })
    .refine((v) => Boolean(v.mealId || v.name), { message: "Say what you cooked", path: ["name"] }),
});
export const eatSchema = z.object({ params: idParams("id"), body: z.object({ portions: portions.default(1) }) });
export const flagFoodSchema = z.object({ params: idParams("id"), body: z.object({ status: z.enum(["running_low", "finished"]) }) });
export const correctFoodSchema = z.object({
  params: idParams("id"),
  body: z
    .object({
      name: trimmed(2, 120).optional(),
      portions,
      portionsLeft: z.coerce.number({ message: "Enter a number" }).int("Use a whole number").min(0, "This can't be below 0").max(MAX_PORTIONS),
      cookedOn,
      note: note(300),
      uses: uses.optional(),
      takeFromStock: z.boolean().default(true),
    })
    .refine((v) => v.portionsLeft <= v.portions, { message: "This can't be more than you cooked", path: ["portionsLeft"] }),
});

export type ListFoodQuery = z.infer<typeof listFoodSchema>["query"];
export type CookInput = z.infer<typeof cookSchema>["body"];
export type CorrectFoodInput = z.infer<typeof correctFoodSchema>["body"];
