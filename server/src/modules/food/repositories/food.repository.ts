import type { PageParams, Paginated } from "../../../shared/pagination/paginate";
import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { FoodView } from "../domain/views";
import type { FoodDTO, FoodRecord, UsedRecord } from "../dto/food.dto";
import { CookedFood } from "../entities/cookedFood.entity";
import { CookedFoodIngredient } from "../entities/cookedFoodIngredient.entity";

/** A pot has at most 60 ingredients, so they come whole. */
const SELECT = `
  SELECT f.id, m.id AS "mealId", f.name, f.cooked_on AS "cookedOn", f.portions, f.portions_left AS "portionsLeft", f.status, CASE WHEN f.status = 'finished' THEN f.status_since END AS "finishedAt", f.note,
         COALESCE((
           SELECT json_agg(json_build_object('itemId', i.id, 'name', i.name, 'quantity', fi.quantity, 'unit', fi.unit,
                    'atHome', CASE WHEN inv.id IS NOT NULL THEN json_build_object('quantity', inv.quantity, 'unit', inv.unit) END) ORDER BY fi.sort_order)
             FROM cooked_food_ingredients fi JOIN items i ON i.id = fi.item_id
             LEFT JOIN household_inventories inv ON inv.item_id = i.id AND inv.household_id = f.household_id AND inv.deleted_at IS NULL
            WHERE fi.food_id = f.id), '[]') AS ingredients
    FROM cooked_foods f LEFT JOIN meals m ON m.id = f.meal_id AND m.deleted_at IS NULL`;

export class FoodRepository extends BaseRepository<CookedFood> {
  static Instance = new FoodRepository();
  private constructor() {
    super(CookedFood);
  }

  /** What is left comes oldest first, since that should be eaten first. What has finished comes newest first. */
  list(householdId: string, view: FoodView, page: PageParams): Promise<Paginated<FoodDTO>> {
    const where = `f.household_id = $1 AND f.deleted_at IS NULL AND f.status ${view === "left" ? "<>" : "="} 'finished'`;
    return this.page(`${SELECT} WHERE ${where} ORDER BY ${view === "left" ? "f.cooked_on, f.created_at" : "f.status_since DESC"}, f.id`, `SELECT count(*)::int AS n FROM cooked_foods f WHERE ${where}`, [householdId], page);
  }

  async detail(id: string, householdId: string): Promise<FoodDTO | null> {
    const [row] = await this.sql<FoodDTO>(`${SELECT} WHERE f.id = $1 AND f.household_id = $2 AND f.deleted_at IS NULL`, [id, householdId]);
    return row ?? null;
  }

  ingredients(foodId: string, tx: Tx): Promise<UsedRecord[]> {
    return this.sql(`SELECT item_id AS "itemId", quantity::float8 AS quantity, unit, taken::float8 AS taken, taken_unit AS "takenUnit" FROM cooked_food_ingredients WHERE food_id = $1`, [foodId], tx);
  }

  async replaceIngredients(foodId: string, rows: UsedRecord[], tx: Tx): Promise<void> {
    const repo = tx.getRepository(CookedFoodIngredient);
    await repo.delete({ foodId });
    if (rows.length) await repo.insert(rows.map((r, sortOrder) => ({ ...r, foodId, sortOrder })));
  }

  lock(id: string, householdId: string, tx: Tx): Promise<FoodRecord | null> {
    return this.repo(tx).findOne({ where: { id, householdId }, lock: { mode: "pessimistic_write" } }) as Promise<FoodRecord | null>;
  }

  async add(data: Omit<FoodRecord, "id"> & { createdBy: string }, tx: Tx): Promise<FoodRecord> {
    return (await this.create(data, tx)) as unknown as FoodRecord;
  }

  save(id: string, data: Partial<Omit<FoodRecord, "id" | "householdId">>, tx: Tx): Promise<void> {
    return this.update(id, data, tx);
  }
}
