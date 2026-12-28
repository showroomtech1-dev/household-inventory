import type { PageParams, Paginated } from "../../../shared/pagination/paginate";
import type { Unit } from "../../../shared/domain/units";
import { BaseRepository, likePattern } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { MealListDTO, MealRecipeDTO, MealStepDTO } from "../dto/meal.dto";
import { Meal } from "../entities/meal.entity";
import { MealIngredient } from "../entities/mealIngredient.entity";
import { MealStep, MealStepPhoto } from "../entities/mealStep.entity";

const COLUMNS = `m.id, m.name, m.description, m.servings, m.is_favourite AS "isFavourite", m.times_planned AS "timesPlanned", m.last_planned_at AS "lastPlannedAt"`;

export class MealRepository extends BaseRepository<Meal> {
  static Instance = new MealRepository();
  private constructor() {
    super(Meal);
  }

  list(householdId: string, f: { search?: string; favourites?: boolean }, page: PageParams): Promise<Paginated<MealListDTO>> {
    const where = `m.household_id = $1 AND m.deleted_at IS NULL AND ($2::text IS NULL OR m.name ILIKE $2) AND (NOT $3::boolean OR m.is_favourite)`;
    return this.page(
      `SELECT ${COLUMNS}, g.n AS "ingredientCount", g.names AS "ingredientNames", (SELECT count(*)::int FROM meal_steps s WHERE s.meal_id = m.id) AS "stepCount"
         FROM meals m CROSS JOIN LATERAL (
           SELECT count(*)::int AS n, COALESCE(array_agg(i.name ORDER BY mi.sort_order), '{}') AS names FROM meal_ingredients mi JOIN items i ON i.id = mi.item_id WHERE mi.meal_id = m.id) g
        WHERE ${where} ORDER BY m.is_favourite DESC, m.times_planned DESC, m.name, m.id`,
      `SELECT count(*)::int AS n FROM meals m WHERE ${where}`,
      [householdId, f.search ? likePattern(f.search) : null, f.favourites ?? false],
      page,
    );
  }

  /** Meals with their ingredients. A meal has at most 60, so they come whole. */
  findMany(ids: string[], householdId: string, tx?: Tx): Promise<MealRecipeDTO[]> {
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

  /** False when it isn't theirs, or was deleted. Held until the photo is saved, so the step can't go in between. */
  async lock(id: string, householdId: string, tx: Tx): Promise<boolean> {
    return (await this.sql(`SELECT id FROM meals WHERE id = $1 AND household_id = $2 AND deleted_at IS NULL FOR UPDATE`, [id, householdId], tx)).length > 0;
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

export class MealStepRepository extends BaseRepository<MealStep> {
  static Instance = new MealStepRepository();
  private constructor() {
    super(MealStep);
  }

  /** A meal has at most 40, so they come whole, with small pictures only. */
  list(mealId: string): Promise<MealStepDTO[]> {
    return this.sql(
      `SELECT s.id, s.text, s.minutes, CASE WHEN p.id IS NOT NULL THEN json_build_object('id', p.id, 'thumbnail', replace(encode(p.thumbnail, 'base64'), chr(10), '')) END AS photo
         FROM meal_steps s LEFT JOIN meal_step_photos p ON p.step_id = s.id WHERE s.meal_id = $1 ORDER BY s.sort_order, s.id`,
      [mealId],
    );
  }

  async exists(mealId: string, id: string, tx: Tx): Promise<boolean> {
    return this.repo(tx).exists({ where: { id, mealId } });
  }

  /** Steps that are still listed are changed in place. The rest go, with their photos. */
  async replace(mealId: string, steps: { id?: string; text: string; minutes: number | null }[], tx: Tx): Promise<void> {
    const repo = this.repo(tx);
    const saved = new Set((await repo.find({ where: { mealId }, select: { id: true } })).map((s) => s.id));
    // An id that isn't one of this meal's steps was removed by someone else meanwhile, so it is added again.
    const rows = steps.map(({ id, ...s }, sortOrder) => ({ ...s, mealId, sortOrder, ...(id && saved.has(id) ? { id } : {}) }));
    const kept = new Set(rows.map((r) => r.id));
    const gone = [...saved].filter((id) => !kept.has(id));
    if (gone.length) await repo.delete(gone);
    await this.createMany(rows, tx);
  }
}

export class MealStepPhotoRepository extends BaseRepository<MealStepPhoto> {
  static Instance = new MealStepPhotoRepository();
  private constructor() {
    super(MealStepPhoto);
  }

  async replace(stepId: string, photo: { data: Buffer; thumbnail: Buffer } | null, tx: Tx): Promise<void> {
    await this.repo(tx).delete({ stepId });
    if (photo) await this.create({ stepId, ...photo }, tx);
  }

  async full(mealId: string, stepId: string, householdId: string): Promise<Buffer | null> {
    const [row] = await this.sql<{ data: Buffer }>(
      `SELECT p.data FROM meal_step_photos p JOIN meal_steps s ON s.id = p.step_id JOIN meals m ON m.id = s.meal_id
        WHERE s.id = $2 AND m.id = $1 AND m.household_id = $3 AND m.deleted_at IS NULL`,
      [mealId, stepId, householdId],
    );
    return row?.data ?? null;
  }
}
