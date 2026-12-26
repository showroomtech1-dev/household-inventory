import type { PageParams, Paginated } from "../../../shared/pagination/paginate";
import type { Unit } from "../../../shared/domain/units";
import { BaseRepository, likePattern } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { MealDTO, MealListDTO } from "../dto/meal.dto";
import { Meal } from "../entities/meal.entity";
import { MealIngredient } from "../entities/mealIngredient.entity";

const COLUMNS = `m.id, m.name, m.description, m.servings, m.is_favourite AS "isFavourite", m.times_planned AS "timesPlanned", m.last_planned_at AS "lastPlannedAt"`;

export class MealRepository extends BaseRepository<Meal> {
  static Instance = new MealRepository();
  private constructor() {
    super(Meal);
  }

  list(householdId: string, f: { search?: string; favourites?: boolean }, page: PageParams): Promise<Paginated<MealListDTO>> {
    const where = `m.household_id = $1 AND m.deleted_at IS NULL AND ($2::text IS NULL OR m.name ILIKE $2) AND (NOT $3::boolean OR m.is_favourite)`;
    return this.page(
      `SELECT ${COLUMNS}, g.n AS "ingredientCount", g.names AS "ingredientNames"
         FROM meals m CROSS JOIN LATERAL (
           SELECT count(*)::int AS n, COALESCE(array_agg(i.name ORDER BY mi.sort_order), '{}') AS names FROM meal_ingredients mi JOIN items i ON i.id = mi.item_id WHERE mi.meal_id = m.id) g
        WHERE ${where} ORDER BY m.is_favourite DESC, m.times_planned DESC, m.name, m.id`,
      `SELECT count(*)::int AS n FROM meals m WHERE ${where}`,
      [householdId, f.search ? likePattern(f.search) : null, f.favourites ?? false],
      page,
    );
  }

  /** Meals with their ingredients. A meal has at most 60, so they come whole. */
  findMany(ids: string[], householdId: string, tx?: Tx): Promise<MealDTO[]> {
    return this.sql(
      `SELECT ${COLUMNS}, COALESCE((
         SELECT json_agg(json_build_object('id', mi.id, 'itemId', i.id, 'name', i.name, 'categoryName', c.name, 'quantity', mi.quantity, 'unit', mi.unit, 'note', mi.note) ORDER BY mi.sort_order)
           FROM meal_ingredients mi JOIN items i ON i.id = mi.item_id LEFT JOIN item_categories c ON c.id = i.category_id WHERE mi.meal_id = m.id), '[]') AS ingredients
         FROM meals m WHERE m.id = ANY($1) AND m.household_id = $2 AND m.deleted_at IS NULL`,
      [ids, householdId],
      tx,
    );
  }

  findByKeys(keys: string[], householdId: string): Promise<{ id: string; name: string; normalizedName: string }[]> {
    return this.sql(`SELECT id, name, normalized_name AS "normalizedName" FROM meals WHERE household_id = $1 AND normalized_name = ANY($2) AND deleted_at IS NULL`, [householdId, keys]);
  }

  async createMeal(data: Partial<Meal>, tx: Tx): Promise<string> {
    return (await this.create(data, tx)).id;
  }

  updateMeal(id: string, data: Partial<Pick<Meal, "name" | "normalizedName" | "description" | "servings" | "isFavourite">>, tx?: Tx): Promise<void> {
    return this.update(id, data, tx);
  }

  async replaceIngredients(mealId: string, rows: { itemId: string; quantity: number; unit: string; note: string | null }[], tx: Tx): Promise<void> {
    const repo = tx.getRepository(MealIngredient);
    await repo.delete({ mealId });
    await repo.insert(rows.map((r, sortOrder) => ({ ...r, mealId, sortOrder })));
  }

  async markPlanned(ids: string[], tx: Tx): Promise<void> {
    await this.sql(`UPDATE meals SET times_planned = times_planned + 1, last_planned_at = now() WHERE id = ANY($1)`, [ids], tx);
  }

  /** What was bought most recently of each item. */
  lastBought(itemIds: string[], householdId: string): Promise<{ itemId: string; quantity: number; unit: Unit }[]> {
    return this.sql(
      `SELECT DISTINCT ON (ti.item_id) ti.item_id AS "itemId", ti.quantity::float8 AS quantity, ti.unit
         FROM shopping_trip_items ti JOIN shopping_trips t ON t.id = ti.trip_id AND t.deleted_at IS NULL
        WHERE t.household_id = $1 AND ti.item_id = ANY($2) AND ti.voided_at IS NULL ORDER BY ti.item_id, t.shopped_on DESC, ti.created_at DESC`,
      [householdId, itemIds],
    );
  }
}
