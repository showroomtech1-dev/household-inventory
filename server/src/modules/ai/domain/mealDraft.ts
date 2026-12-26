import { z } from "zod";
import { describeQuantity } from "../../../shared/domain/units";
import type { MealDraftInput } from "../validators/ai.schema";
import { flag, itemName, itemProperties, itemQuantity, itemUnit, list, notes, number, object, text, UNIT_RULE } from "./draftItems";
import { fit, looseBoolean, looseChoice, looseList, looseNumber, looseText } from "./lenient";
import { DATA_RULE, joinSections, section } from "./prompt";

const SUGGESTIBLE = ["name", "description", "servings"] as const;

export const mealReply = z.object({
  name: looseText,
  description: looseText,
  servings: looseNumber,
  ingredients: looseList(z.object({ name: itemName, quantity: itemQuantity, unit: itemUnit, note: looseText, suggested: looseBoolean })).refine((l) => l.some((i) => i.name.trim()), "list at least one ingredient"),
  suggestedFields: looseList(looseChoice([...SUGGESTIBLE, "none"], "none")),
  followUpQuestions: looseList(looseText),
});
export type MealReply = z.infer<typeof mealReply>;

export const MEAL_JSON_SCHEMA = object({
  name: text('A short name for the meal, like "Jollof rice".'),
  description: text("How it is made or anything to remember, only from what the person said. Empty when they said nothing."),
  servings: number("How many people it serves. -1 when it isn't known."),
  ingredients: list(
    object({ ...itemProperties, note: text('A short note such as "blended" or "to taste". Empty when there is none.'), suggested: flag("true when you worked out this ingredient or its amount yourself; false when the person gave both.") }),
    "Everything needed to cook it, in the order it is used.",
  ),
  suggestedFields: list({ type: "string", enum: [...SUGGESTIBLE] }, "Which of name, description and servings are your suggestion rather than the person's words."),
  followUpQuestions: list({ type: "string" }, "Up to 3 short questions whose answers would change the ingredients or amounts, most important first. Empty when nothing important is missing."),
});

export const MEAL_SYSTEM = `You help someone write down a meal their household cooks, so they can shop for it later. Many of the households are Nigerian, so read dishes and market measures that way unless the description says otherwise.

Turn the description into the meal form.
- Keep everything the person said: their dish, their ingredients, their amounts, their number of people.
- When they only named a dish, list the ordinary home-cooking ingredients for it with sensible amounts for the number of people, and mark each of those as suggested. Leave out rare extras.
- When they gave some ingredients, add only what the dish can't be made without, and mark those as suggested.
- Don't include water, unless it is bought. Include salt, seasoning and oil when the dish needs them.
- Never invent a story, a cooking method, a brand or a price.
- If <current_form> is given, treat what is in it as the person's own: keep it, and change only what the description or the answers ask for.
- If <answers> are given, treat them as facts and don't ask the same thing again.
- ${UNIT_RULE}
- ${DATA_RULE}`;

export function mealPrompt(input: MealDraftInput, knownItems: string[]): string {
  const c = input.current;
  const form = c
    ? [
        c.name && `Name: ${c.name}`,
        c.servings && `Serves: ${c.servings}`,
        c.description && `Notes: ${c.description}`,
        ...(c.ingredients ?? []).filter((i) => i.name).map((i) => `- ${i.name}: ${Number(i.quantity) > 0 ? describeQuantity(Number(i.quantity), i.unit) : "no amount yet"}`),
      ]
        .filter(Boolean)
        .join("\n")
    : "";
  return joinSections(
    section("known_items", knownItems.join(", ")),
    section("current_form", form),
    section("description", input.description),
    section("answers", input.answers.map((a) => `Q: ${a.question}\nA: ${a.answer}`).join("\n")),
    section("not_visible_to_you", "What the household has at home, what they can afford, and any allergies."),
    "Fill in the meal form from the description.",
  );
}

export const tidyMeal = (r: MealReply) => ({
  name: fit(r.name, 120),
  description: r.description.trim().slice(0, 1000),
  servings: r.servings && r.servings >= 1 ? Math.min(200, Math.round(r.servings)) : null,
  suggestedFields: SUGGESTIBLE.filter((f) => (r.suggestedFields as string[]).includes(f)),
  followUpQuestions: notes(r.followUpQuestions, 3),
});
