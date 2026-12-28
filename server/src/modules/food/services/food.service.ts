import { can } from "../../../config/permissions";
import { plural } from "../../../shared/domain/text";
import { convert, round3 } from "../../../shared/domain/units";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import { daysBetween, todayIn } from "../../../shared/utils/dates";
import { worsened } from "../../inventory/domain/stockRules";
import { CatalogueService } from "../../catalogue/services/catalogue.service";
import { InventoryRepository } from "../../inventory/repositories/inventory.repository";
import { InventoryService } from "../../inventory/services/inventory.service";
import { MealService } from "../../meals/services/meal.service";
import { NotificationService } from "../../notifications/services/notification.service";
import { foodStatus, recipeFor, stockMove } from "../domain/foodRules";
import type { FoodDTO, FoodRecord, IngredientDTO, UsedRecord } from "../dto/food.dto";
import { FoodRepository } from "../repositories/food.repository";
import type { CookInput, CorrectFoodInput, ListFoodQuery } from "../validators/food.schema";

/** Food after it is cooked: how much is left, and when it finished. */
export class FoodService {
  static Instance = new FoodService();
  private constructor(
    private readonly food = FoodRepository.Instance,
    private readonly meals = MealService.Instance,
    private readonly catalogue = CatalogueService.Instance,
    private readonly stock = InventoryRepository.Instance,
    private readonly inventory = InventoryService.Instance,
    private readonly notifications = NotificationService.Instance,
  ) {}

  list(actor: Actor, query: ListFoodQuery) {
    return this.food.list(actor.householdId, query.view, query);
  }

  async detail(actor: Actor, id: string): Promise<FoodDTO> {
    const row = await this.food.detail(id, actor.householdId);
    if (!row) throw AppError.notFound("Cooked food not found");
    return row;
  }

  /** Changes nothing: the person looks at the amounts first. */
  async recipe(actor: Actor, mealId: string, portions?: number): Promise<IngredientDTO[]> {
    const meal = await this.meals.recipe(actor, mealId);
    const rows = await this.stock.stockOf(
      meal.ingredients.map((i) => i.itemId),
      actor.householdId,
    );
    return recipeFor(meal.ingredients, (portions ?? meal.servings) / meal.servings, new Map(rows.map((r) => [r.itemId, r])));
  }

  async cook(actor: Actor, input: CookInput): Promise<{ id: string }> {
    this.assertStock(actor, input);
    const name = input.mealId ? (await this.meals.recipe(actor, input.mealId)).name : input.name!;
    return runInTransaction(async (tx) => {
      const { portions, cookedOn, note = null } = input;
      const { id } = await this.food.add(
        {
          householdId: actor.householdId,
          mealId: input.mealId ?? null,
          name,
          cookedOn,
          portions,
          portionsLeft: portions,
          status: foodStatus(portions, portions, false),
          flaggedLow: false,
          statusSince: new Date(),
          note,
          createdBy: actor.id,
        },
        tx,
      );
      await this.setIngredients(actor, { id, name }, input.uses, input.takeFromStock, tx);
      return { id };
    });
  }

  async eat(actor: Actor, id: string, portions: number): Promise<{ portionsLeft: number }> {
    return runInTransaction(async (tx) => {
      const row = await this.locked(actor, id, tx);
      if (row.status === "finished") throw AppError.conflict(`${row.name} has already finished`);
      const portionsLeft = Math.max(0, row.portionsLeft - portions);
      await this.change(actor, row, { portionsLeft }, tx);
      return { portionsLeft };
    });
  }

  /** "Almost finished" leaves the count alone. "Finished" empties the pot. */
  async flag(actor: Actor, id: string, status: "running_low" | "finished"): Promise<void> {
    await runInTransaction(async (tx) => {
      const row = await this.locked(actor, id, tx);
      if (row.status === status) return; // already so: nobody to tell again
      if (status === "finished") return this.change(actor, row, { portionsLeft: 0 }, tx);
      if (row.status === "finished") throw AppError.conflict(`${row.name} has already finished. Correct the portions if some is left.`);
      return this.change(actor, row, { flaggedLow: true }, tx);
    });
  }

  /** Sets it to what the person says is there, which can also bring back something marked finished by mistake. */
  async correct(actor: Actor, id: string, input: CorrectFoodInput): Promise<void> {
    this.assertStock(actor, input);
    await runInTransaction(async (tx) => {
      const row = await this.locked(actor, id, tx);
      const { name = row.name, portions, portionsLeft, cookedOn, note = row.note } = input;
      const recounted = portions !== row.portions || portionsLeft !== row.portionsLeft;
      await this.change(actor, row, { name, portions, portionsLeft, cookedOn, note, flaggedLow: recounted ? false : row.flaggedLow }, tx);
      if (input.uses) await this.setIngredients(actor, { id, name }, input.uses, input.takeFromStock, tx);
    });
  }

  /** Household stock isn't put back: some of it may really have been used. */
  async remove(actor: Actor, id: string): Promise<void> {
    await runInTransaction(async (tx) => {
      await this.locked(actor, id, tx);
      await this.food.softDelete(id, tx);
    });
  }

  /** Anyone may say what went in. Changing household stock is for those who manage it. */
  private assertStock(actor: Actor, input: Pick<CookInput, "takeFromStock"> & { uses?: CookInput["uses"] }): void {
    if (input.uses?.length && input.takeFromStock && !can(actor, "inventory.manage")) throw AppError.forbidden("Only an owner or manager can take ingredients out of household stock");
  }

  /** Replaces the pot's ingredients, and moves only the difference in household stock. */
  private async setIngredients(actor: Actor, food: { id: string; name: string }, uses: CookInput["uses"], takeFromStock: boolean, tx: Tx): Promise<void> {
    const items = await this.catalogue.resolve(actor, uses, tx);
    const twice = items.find((item, i) => items.findIndex((x) => x.id === item.id) !== i);
    if (twice) throw AppError.unprocessable(`${twice.name} is listed twice`);
    const before = new Map((await this.food.ingredients(food.id, tx)).map((r) => [r.itemId, r]));
    const after = new Map(uses.map(({ quantity, unit }, i) => [items[i].id, { quantity, unit }]));
    const moved = takeFromStock ? await this.inventory.moveForFood(actor, [...before.keys(), ...after.keys()], (itemId, unit) => stockMove(before.get(itemId), after.get(itemId), unit), food.name, tx) : null;
    const rows = [...after].map(([itemId, amount]): UsedRecord => {
      const { taken = 0, takenUnit = null } = before.get(itemId) ?? {};
      const move = moved?.get(itemId);
      if (!move) return { itemId, ...amount, taken, takenUnit };
      const earlier = takenUnit ? (convert(taken, takenUnit, move.unit) ?? 0) : 0;
      return { itemId, ...amount, taken: Math.max(0, round3(earlier + move.quantity)), takenUnit: move.unit };
    });
    await this.food.replaceIngredients(food.id, rows, tx);
  }

  private async locked(actor: Actor, id: string, tx: Tx): Promise<FoodRecord> {
    const row = await this.food.lock(id, actor.householdId, tx);
    if (!row) throw AppError.notFound("Cooked food not found");
    return row;
  }

  /** Every change goes through here: decide the status, save, and tell the household if it got worse. */
  private async change(actor: Actor, row: FoodRecord, next: Partial<Pick<FoodRecord, "name" | "portions" | "portionsLeft" | "cookedOn" | "note" | "flaggedLow">>, tx: Tx): Promise<void> {
    const merged = { ...row, ...next };
    const status = foodStatus(merged.portions, merged.portionsLeft, merged.flaggedLow);
    const statusSince = status === row.status ? row.statusSince : new Date();
    const flaggedLow = status === "running_low" && merged.flaggedLow;
    await this.food.save(row.id, { ...next, flaggedLow, status, statusSince }, tx);
    if (worsened(row.status, status)) await this.announce(actor, { ...merged, status, statusSince }, tx);
  }

  private announce(actor: Actor, row: FoodRecord, tx: Tx): Promise<void> {
    const finished = row.status === "finished";
    const type = finished ? "food.finished" : "food.running_low";
    const days = Math.max(0, daysBetween(row.cookedOn, todayIn(actor.timeZone)));
    const body = finished ? `It lasted ${days === 0 ? "less than a day" : plural(days, "day")}. Time to plan the next meal.` : `${plural(row.portionsLeft, "portion")} left.`;
    return this.notifications.notify(
      { householdId: row.householdId, type, title: `${row.name} ${finished ? "has finished" : "is almost finished"}`, body, linkPath: "/meals/cooked", dedupeKey: `${type}:${row.id}:${row.statusSince.getTime()}` },
      tx,
    );
  }
}
