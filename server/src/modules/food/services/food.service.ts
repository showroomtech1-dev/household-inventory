import { can } from "../../../config/permissions";
import { plural } from "../../../shared/domain/text";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import { daysBetween, todayIn } from "../../../shared/utils/dates";
import { worsened } from "../../inventory/domain/stockRules";
import { InventoryRepository } from "../../inventory/repositories/inventory.repository";
import { InventoryService } from "../../inventory/services/inventory.service";
import { MealService } from "../../meals/services/meal.service";
import { NotificationService } from "../../notifications/services/notification.service";
import { foodStatus, ingredientUses } from "../domain/foodRules";
import type { FoodRecord, IngredientUse } from "../dto/food.dto";
import { FoodRepository } from "../repositories/food.repository";
import type { CookInput, CorrectFoodInput, ListFoodQuery } from "../validators/food.schema";

/** Food after it is cooked: how much is left, and when it finished. */
export class FoodService {
  static Instance = new FoodService();
  private constructor(
    private readonly food = FoodRepository.Instance,
    private readonly meals = MealService.Instance,
    private readonly stock = InventoryRepository.Instance,
    private readonly inventory = InventoryService.Instance,
    private readonly notifications = NotificationService.Instance,
  ) {}

  list(actor: Actor, query: ListFoodQuery) {
    return this.food.list(actor.householdId, query.view, query);
  }

  /** Changes nothing: the person looks at the amounts first. */
  async uses(actor: Actor, mealId: string, portions?: number): Promise<IngredientUse[]> {
    const meal = await this.meals.detail(actor, mealId);
    const rows = await this.stock.stockOf(
      meal.ingredients.map((i) => i.itemId),
      actor.householdId,
    );
    return ingredientUses(meal.ingredients, (portions ?? meal.servings) / meal.servings, new Map(rows.map((r) => [r.itemId, r])));
  }

  async cook(actor: Actor, input: CookInput): Promise<{ id: string }> {
    // Anyone may say what they cooked. Taking things out of stock is for those who manage it.
    if (input.uses.length && !can(actor, "inventory.manage")) throw AppError.forbidden("Only an owner or manager can take ingredients out of household stock");
    const name = input.mealId ? (await this.meals.detail(actor, input.mealId)).name : input.name!;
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
      await this.inventory.useUp(actor, input.uses, `Cooked ${name}`, tx);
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
    await runInTransaction(async (tx) => {
      const row = await this.locked(actor, id, tx);
      const { portions, portionsLeft, cookedOn, note = row.note } = input;
      const recounted = portions !== row.portions || portionsLeft !== row.portionsLeft;
      await this.change(actor, row, { portions, portionsLeft, cookedOn, note, flaggedLow: recounted ? false : row.flaggedLow }, tx);
    });
  }

  /** Household stock isn't put back: some of it may really have been used. */
  async remove(actor: Actor, id: string): Promise<void> {
    await runInTransaction(async (tx) => {
      await this.locked(actor, id, tx);
      await this.food.softDelete(id, tx);
    });
  }

  private async locked(actor: Actor, id: string, tx: Tx): Promise<FoodRecord> {
    const row = await this.food.lock(id, actor.householdId, tx);
    if (!row) throw AppError.notFound("Cooked food not found");
    return row;
  }

  /** Every change goes through here: decide the status, save, and tell the household if it got worse. */
  private async change(actor: Actor, row: FoodRecord, next: Partial<Pick<FoodRecord, "portions" | "portionsLeft" | "cookedOn" | "note" | "flaggedLow">>, tx: Tx): Promise<void> {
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
