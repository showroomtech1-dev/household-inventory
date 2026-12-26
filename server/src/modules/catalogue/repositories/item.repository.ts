import { In } from "typeorm";
import type { PageParams, Paginated } from "../../../shared/pagination/paginate";
import { BaseRepository, likePattern } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { ItemListDTO, ItemRecord } from "../dto/catalogue.dto";
import { Item } from "../entities/item.entity";

/** The latest bought line of item `i`, as JSON. Voided lines never count. */
export const LAST_PURCHASE_SQL = `(
  SELECT json_build_object('quantity', ti.quantity, 'unit', ti.unit, 'totalPrice', ti.total_price, 'marketId', t.market_id, 'marketName', t.market_name, 'purchasedOn', t.shopped_on)
    FROM shopping_trip_items ti JOIN shopping_trips t ON t.id = ti.trip_id AND t.deleted_at IS NULL
   WHERE ti.item_id = i.id AND ti.voided_at IS NULL
   ORDER BY t.shopped_on DESC, ti.created_at DESC LIMIT 1)`;

/** The latest review of item `i`, as JSON. */
export const LAST_REVIEW_SQL = `(
  SELECT json_build_object('rating', r.rating, 'note', r.note, 'marketName', t.market_name, 'purchasedOn', t.shopped_on)
    FROM shopping_trip_items ti JOIN shopping_trip_item_reviews r ON r.trip_item_id = ti.id JOIN shopping_trips t ON t.id = ti.trip_id AND t.deleted_at IS NULL
   WHERE ti.item_id = i.id AND ti.voided_at IS NULL
   ORDER BY t.shopped_on DESC, ti.created_at DESC LIMIT 1)`;

/** Household stock of item `i`, as JSON. */
export const STOCK_SQL = `(
  SELECT json_build_object('inventoryId', inv.id, 'quantity', inv.quantity, 'unit', inv.unit, 'status', inv.status)
    FROM household_inventories inv WHERE inv.item_id = i.id AND inv.household_id = i.household_id AND inv.deleted_at IS NULL LIMIT 1)`;

export class ItemRepository extends BaseRepository<Item> {
  static Instance = new ItemRepository();
  private constructor() {
    super(Item);
  }

  findMany(ids: string[], householdId: string, tx?: Tx): Promise<ItemRecord[]> {
    return this.repo(tx).find({ where: { id: In(ids), householdId }, take: ids.length }) as Promise<ItemRecord[]>;
  }

  findByKeys(keys: string[], householdId: string, tx?: Tx): Promise<(ItemRecord & { normalizedName: string })[]> {
    return this.repo(tx).find({ where: { normalizedName: In(keys), householdId }, take: keys.length }) as Promise<(ItemRecord & { normalizedName: string })[]>;
  }

  /** The household's item names, most recently added first. */
  async names(householdId: string, limit: number): Promise<string[]> {
    return (await this.repo().find({ where: { householdId }, select: { name: true }, order: { createdAt: "DESC" }, take: limit })).map((i) => i.name);
  }

  /** Adds new items; one that appeared in the meantime is left alone (UQ_items_name). */
  async insertMissing(rows: { householdId: string; name: string; normalizedName: string; categoryId: string | null; defaultUnit: string; createdBy: string }[], tx: Tx): Promise<void> {
    if (rows.length) await this.repo(tx).createQueryBuilder().insert().values(rows).orIgnore().execute();
  }

  updateItem(id: string, data: { name?: string; normalizedName?: string; categoryId?: string | null; defaultUnit?: string }, tx?: Tx): Promise<void> {
    return this.update(id, data, tx);
  }

  search(householdId: string, filter: { search?: string; categoryId?: string }, page: PageParams): Promise<Paginated<ItemListDTO>> {
    const where = `i.household_id = $1 AND i.deleted_at IS NULL AND ($2::text IS NULL OR i.name ILIKE $2) AND ($3::uuid IS NULL OR i.category_id = $3)`;
    return this.page(
      `SELECT i.id, i.name, i.category_id AS "categoryId", i.default_unit AS "defaultUnit", c.name AS "categoryName", ${STOCK_SQL} AS stock, ${LAST_PURCHASE_SQL} AS "lastPurchase"
         FROM items i LEFT JOIN item_categories c ON c.id = i.category_id WHERE ${where} ORDER BY i.name, i.id`,
      `SELECT count(*)::int AS n FROM items i WHERE ${where}`,
      [householdId, filter.search ? likePattern(filter.search) : null, filter.categoryId ?? null],
      page,
    );
  }
}
