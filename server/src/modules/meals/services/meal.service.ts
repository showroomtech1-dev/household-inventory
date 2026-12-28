import { normaliseName } from "../../../shared/domain/text";
import { compatible, convert, round3 } from "../../../shared/domain/units";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import type { PhotoInput } from "../../../shared/utils/zod";
import { CatalogueService } from "../../catalogue/services/catalogue.service";
import { InventoryRepository } from "../../inventory/repositories/inventory.repository";
import { ListItemService } from "../../lists/services/listItem.service";
import { consolidate, type IngredientNeed } from "../domain/planning";
import { MEAL_TEMPLATES } from "../domain/templates";
import type { MealDTO, MealRecipeDTO, PlannedIngredient, TemplateDTO } from "../dto/meal.dto";
import { MealRepository, MealStepPhotoRepository, MealStepRepository } from "../repositories/meal.repository";
import type { GenerateListInput, ListMealsQuery, MealInput, MealPick } from "../validators/meal.schema";

export class MealService {
  static Instance = new MealService();
  private constructor(
    private readonly meals = MealRepository.Instance,
    private readonly steps = MealStepRepository.Instance,
    private readonly photos = MealStepPhotoRepository.Instance,
    private readonly catalogue = CatalogueService.Instance,
    private readonly inventory = InventoryRepository.Instance,
    private readonly listItems = ListItemService.Instance,
  ) {}

  list(actor: Actor, query: ListMealsQuery) {
    return this.meals.list(actor.householdId, query, query);
  }

  /** The meal and what goes in it, without how it is made. */
  async recipe(actor: Actor, id: string): Promise<MealRecipeDTO> {
    const [meal] = await this.meals.findMany([id], actor.householdId);
    if (!meal) throw AppError.notFound("Meal not found");
    return meal;
  }

  async detail(actor: Actor, id: string): Promise<MealDTO> {
    const meal = await this.recipe(actor, id);
    return { ...meal, steps: await this.steps.list(id) };
  }

  async stepPhoto(actor: Actor, id: string, stepId: string): Promise<string> {
    const data = await this.photos.full(id, stepId, actor.householdId);
    if (!data) throw AppError.notFound("This step has no photo");
    return data.toString("base64");
  }

  async setStepPhoto(actor: Actor, id: string, stepId: string, photo: PhotoInput | null): Promise<void> {
    await runInTransaction(async (tx) => {
      if (!(await this.meals.lock(id, actor.householdId, tx))) throw AppError.notFound("Meal not found");
      if (!(await this.steps.exists(id, stepId, tx))) throw AppError.notFound("That step was removed");
      await this.photos.replace(stepId, photo, tx);
    });
  }

  private saveSteps(mealId: string, steps: NonNullable<MealInput["steps"]>, tx: Tx): Promise<void> {
    return this.steps.replace(
      mealId,
      steps.map(({ id, text, minutes = null }) => ({ id, text, minutes })),
      tx,
    );
  }

  private async assertNameFree(actor: Actor, name: string, exceptId?: string): Promise<string> {
    const key = normaliseName(name);
    const [clash] = await this.meals.findByKeys([key], actor.householdId);
    if (clash && clash.id !== exceptId) throw AppError.conflict(`You already have a meal called "${clash.name}"`, [{ field: "name", message: "You already have a meal with this name" }]);
    return key;
  }

  /** The same ingredient typed twice becomes one line when the units agree. */
  private async saveIngredients(actor: Actor, mealId: string, input: MealInput["ingredients"], tx: Tx): Promise<void> {
    const items = await this.catalogue.resolve(actor, input, tx);
    const rows = new Map<string, { itemId: string; quantity: number; unit: (typeof input)[number]["unit"]; note: string | null }>();
    input.forEach((line, i) => {
      const { id, name } = items[i];
      const existing = rows.get(id);
      if (!existing) {
        rows.set(id, { itemId: id, quantity: line.quantity, unit: line.unit, note: line.note ?? null });
        return;
      }
      if (!compatible(existing.unit, line.unit)) {
        const message = `${name} is listed twice, in ${existing.unit} and ${line.unit}. Keep one of them.`;
        throw AppError.unprocessable(message, [{ field: `ingredients.${i}.name`, message }]);
      }
      existing.quantity = round3(existing.quantity + convert(line.quantity, line.unit, existing.unit)!);
    });
    await this.meals.replaceIngredients(mealId, [...rows.values()], tx);
  }

  private async insert(actor: Actor, input: MealInput, normalizedName: string, tx: Tx): Promise<string> {
    const { ingredients, steps = [], ...fields } = input;
    const id = await this.meals.createMeal({ ...fields, normalizedName, householdId: actor.householdId, createdBy: actor.id }, tx);
    await this.saveIngredients(actor, id, ingredients, tx);
    await this.saveSteps(id, steps, tx);
    return id;
  }

  async create(actor: Actor, input: MealInput): Promise<MealDTO> {
    const key = await this.assertNameFree(actor, input.name);
    const id = await runInTransaction((tx) => this.insert(actor, input, key, tx));
    return this.detail(actor, id);
  }

  async update(actor: Actor, id: string, input: MealInput): Promise<MealDTO> {
    await this.recipe(actor, id);
    const { ingredients, steps, ...fields } = input;
    const normalizedName = await this.assertNameFree(actor, input.name, id);
    await runInTransaction(async (tx) => {
      // This also holds the meal, so two people saving at once can't mix their steps.
      await this.meals.updateMeal(id, { ...fields, normalizedName }, tx);
      await this.saveIngredients(actor, id, ingredients, tx);
      if (steps) await this.saveSteps(id, steps, tx);
    });
    return this.detail(actor, id);
  }

  async setFavourite(actor: Actor, id: string, isFavourite: boolean): Promise<void> {
    await this.recipe(actor, id);
    await this.meals.updateMeal(id, { isFavourite });
  }

  async remove(actor: Actor, id: string): Promise<void> {
    await this.recipe(actor, id);
    await this.meals.softDelete(id);
  }

  async templates(actor: Actor): Promise<TemplateDTO[]> {
    const keys = MEAL_TEMPLATES.map((t) => normaliseName(t.name));
    const owned = new Set((await this.meals.findByKeys(keys, actor.householdId)).map((m) => m.normalizedName));
    return MEAL_TEMPLATES.map((t) => ({ ...t, added: owned.has(normaliseName(t.name)), ingredients: t.ingredients.map(([name, quantity, unit]) => ({ name, quantity, unit })) }));
  }

  /** Copies starter meals into the household; ones it already has are skipped. */
  async addTemplates(actor: Actor, keys: string[]): Promise<{ added: number }> {
    const wanted = (await this.templates(actor)).filter((t) => keys.includes(t.key) && !t.added);
    await runInTransaction(async (tx) => {
      for (const t of wanted) await this.insert(actor, { name: t.name, description: null, servings: t.servings, isFavourite: false, ingredients: t.ingredients.map((i) => ({ ...i, note: null })) }, normaliseName(t.name), tx);
    });
    return { added: wanted.length };
  }

  /** What these meals need, what is already at home, and what is left to buy. Saves nothing. */
  async plan(actor: Actor, picks: MealPick[]): Promise<PlannedIngredient[]> {
    const meals = new Map(
      (
        await this.meals.findMany(
          picks.map((p) => p.mealId),
          actor.householdId,
        )
      ).map((m) => [m.id, m]),
    );
    if (meals.size !== picks.length) throw AppError.notFound("One of those meals no longer exists");
    const needs: IngredientNeed[] = picks.flatMap(({ mealId, servings }) => {
      const meal = meals.get(mealId)!;
      return meal.ingredients.map((i) => ({ itemId: i.itemId, name: i.name, categoryName: i.categoryName, quantity: i.quantity, unit: i.unit, meal: meal.name, scale: (servings ?? meal.servings) / meal.servings }));
    });
    const itemIds = [...new Set(needs.map((n) => n.itemId))];
    const [stock, bought] = await Promise.all([this.inventory.stockOf(itemIds, actor.householdId), this.meals.lastBought(itemIds, actor.householdId)]);
    return consolidate(needs, new Map(stock.map((s) => [s.itemId, s])), new Map(bought.map((b) => [b.itemId, { quantity: b.quantity, unit: b.unit }])));
  }

  /** Puts the plan on a shopping list, merging with what is already there. */
  async generate(actor: Actor, input: GenerateListInput) {
    const plan = await this.plan(actor, input.meals);
    const items = input.items ?? plan.filter((p) => p.toBuy > 0).map((p) => ({ itemId: p.itemId, quantity: p.toBuy, unit: p.unit }));
    const atHome = plan.filter((p) => p.toBuy === 0).map((p) => p.name);
    if (!items.length) return { listId: null, added: 0, merged: 0, skipped: 0, atHome };
    return runInTransaction(async (tx) => {
      const target = input.newList ? { create: input.newList } : { listId: input.listId };
      const result = await this.listItems.addWithin(
        actor,
        target,
        items.map((i) => ({ ...i, priority: "normal" as const, source: "meal" as const })),
        tx,
      );
      await this.meals.markPlanned(
        input.meals.map((m) => m.mealId),
        tx,
      );
      return { ...result, atHome };
    });
  }
}
