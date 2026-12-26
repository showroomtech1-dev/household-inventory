import { IsNull } from "typeorm";
import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { CategoryDTO } from "../dto/catalogue.dto";
import { ItemCategory } from "../entities/itemCategory.entity";

export class CategoryRepository extends BaseRepository<ItemCategory> {
  static Instance = new CategoryRepository();
  private builtIn?: Map<string, string>;
  private constructor() {
    super(ItemCategory);
  }

  /** Built-in categories plus the household's own; a household has few, so this is one bounded list. */
  listVisible(householdId: string): Promise<CategoryDTO[]> {
    return this.sql(
      `SELECT c.id, c.name, c.household_id IS NOT NULL AS custom,
              (SELECT count(*)::int FROM items i WHERE i.category_id = c.id AND i.household_id = $1 AND i.deleted_at IS NULL) AS "itemCount"
         FROM item_categories c
        WHERE (c.household_id IS NULL OR c.household_id = $1) AND c.deleted_at IS NULL
        ORDER BY c.sort_order, c.name LIMIT 200`,
      [householdId],
    );
  }

  async isVisible(id: string, householdId: string, tx?: Tx): Promise<boolean> {
    return this.repo(tx).exists({
      where: [
        { id, householdId: IsNull() },
        { id, householdId },
      ],
    });
  }

  findOwn(id: string, householdId: string): Promise<{ id: string; name: string } | null> {
    return this.repo().findOne({ where: { id, householdId } });
  }

  async nameTaken(name: string, householdId: string, exceptId?: string): Promise<boolean> {
    const rows = await this.sql(`SELECT 1 FROM item_categories WHERE (household_id IS NULL OR household_id = $1) AND lower(name) = lower($2) AND deleted_at IS NULL AND id IS DISTINCT FROM $3::uuid LIMIT 1`, [
      householdId,
      name,
      exceptId ?? null,
    ]);
    return rows.length > 0;
  }

  createCategory(householdId: string, name: string): Promise<{ id: string; name: string }> {
    return this.create({ householdId, name });
  }

  rename(id: string, name: string): Promise<void> {
    return this.update(id, { name });
  }

  /** Items keep existing, uncategorised. */
  async retire(id: string, householdId: string, tx: Tx): Promise<void> {
    await this.sql(`UPDATE items SET category_id = NULL, updated_at = now() WHERE category_id = $1 AND household_id = $2`, [id, householdId], tx);
    await this.softDelete(id, tx);
  }

  /** Built-in category ids by name. They come from a migration and never change while running. */
  async builtInId(name: string): Promise<string | null> {
    this.builtIn ??= new Map((await this.repo().find({ where: { householdId: IsNull() }, take: 100 })).map((c) => [c.name, c.id]));
    return this.builtIn.get(name) ?? null;
  }
}
