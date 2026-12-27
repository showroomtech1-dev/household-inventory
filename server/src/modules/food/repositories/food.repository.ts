import type { PageParams, Paginated } from "../../../shared/pagination/paginate";
import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { FoodView } from "../domain/views";
import type { FoodDTO, FoodRecord } from "../dto/food.dto";
import { CookedFood } from "../entities/cookedFood.entity";

export class FoodRepository extends BaseRepository<CookedFood> {
  static Instance = new FoodRepository();
  private constructor() {
    super(CookedFood);
  }

  /** What is left comes oldest first, since that should be eaten first. What has finished comes newest first. */
  list(householdId: string, view: FoodView, page: PageParams): Promise<Paginated<FoodDTO>> {
    const where = `f.household_id = $1 AND f.deleted_at IS NULL AND f.status ${view === "left" ? "<>" : "="} 'finished'`;
    return this.page(
      `SELECT f.id, m.id AS "mealId", f.name, f.cooked_on AS "cookedOn", f.portions, f.portions_left AS "portionsLeft", f.status, CASE WHEN f.status = 'finished' THEN f.status_since END AS "finishedAt", f.note
         FROM cooked_foods f LEFT JOIN meals m ON m.id = f.meal_id AND m.deleted_at IS NULL WHERE ${where} ORDER BY ${view === "left" ? "f.cooked_on, f.created_at" : "f.status_since DESC"}, f.id`,
      `SELECT count(*)::int AS n FROM cooked_foods f WHERE ${where}`,
      [householdId],
      page,
    );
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
