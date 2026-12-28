import { z } from "zod";
import { paginationQuery } from "../../../shared/pagination/paginate";
import { hasItemRef, idParams, isoDate, ITEM_REF_ERROR, itemRef, note, photo, quantity, queryBool, trimmed, unit, uuid } from "../../../shared/utils/zod";
import { MEAL_TEMPLATES } from "../domain/templates";

const servings = z.coerce.number().int("Use a whole number").min(1, "At least 1").max(200, "At most 200");
const ingredient = z.object({ ...itemRef, quantity, unit, note: note(200) }).refine(hasItemRef, ITEM_REF_ERROR);
/** A step that is already saved sends its id, which keeps its photo. */
const step = z.object({ id: uuid.optional(), text: trimmed(1, 600), minutes: z.coerce.number().int("Use a whole number").min(1, "At least 1").max(1440, "At most 1440").nullish() });
const steps = z
  .array(step)
  .max(40, "Use at most 40 steps")
  .refine((list) => new Set(list.flatMap((s) => s.id ?? [])).size === list.filter((s) => s.id).length, "Each step can be listed once");
const meal = z.object({
  name: trimmed(2, 120),
  description: note(1000),
  servings: servings.default(4),
  isFavourite: z.boolean().default(false),
  ingredients: z.array(ingredient).min(1, "Add at least one ingredient").max(60),
  /** Left as they are when not sent. */ steps: steps.optional(),
});
const picks = z
  .array(z.object({ mealId: uuid, servings: servings.optional() }))
  .min(1, "Choose at least one meal")
  .max(20)
  .refine((m) => new Set(m.map((x) => x.mealId)).size === m.length, "Each meal can be chosen once");

export const listMealsSchema = z.object({ query: z.object({ ...paginationQuery, search: z.string().trim().max(100).optional(), favourites: queryBool.optional() }) });
export const createMealSchema = z.object({ body: meal });
export const updateMealSchema = z.object({ params: idParams("id"), body: meal });
export const favouriteMealSchema = z.object({ params: idParams("id"), body: z.object({ isFavourite: z.boolean() }) });
export const mealIdSchema = z.object({ params: idParams("id") });
export const mealStepSchema = z.object({ params: idParams("id", "stepId") });
export const setStepPhotoSchema = z.object({ params: idParams("id", "stepId"), body: photo });
export const addTemplatesSchema = z.object({
  body: z.object({
    keys: z
      .array(z.enum(MEAL_TEMPLATES.map((t) => t.key) as [string, ...string[]]))
      .min(1)
      .max(MEAL_TEMPLATES.length),
  }),
});
export const planMealsSchema = z.object({ body: z.object({ meals: picks }) });
export const generateListSchema = z.object({
  body: z.object({
    meals: picks,
    /** Omit both to use the current list. */
    listId: uuid.optional(),
    newList: z.object({ name: trimmed(1, 120).optional(), plannedFor: isoDate.optional() }).optional(),
    /** What the person decided after reviewing the plan. Without it, everything that isn't at home is added. */
    items: z
      .array(z.object({ itemId: uuid, quantity, unit }))
      .min(1, "Choose at least one item")
      .max(200)
      .optional(),
  }),
});

export type ListMealsQuery = z.infer<typeof listMealsSchema>["query"];
export type MealInput = z.infer<typeof createMealSchema>["body"];
export type MealPick = z.infer<typeof planMealsSchema>["body"]["meals"][number];
export type GenerateListInput = z.infer<typeof generateListSchema>["body"];
