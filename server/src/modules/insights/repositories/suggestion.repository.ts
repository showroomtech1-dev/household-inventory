import { AppDataSource } from "../../../infrastructure/database/dataSource";
import { ON_LIST_SQL } from "../../inventory/repositories/inventory.repository";
import type { AttentionRow, FrequentIngredientDTO, RegularRow, TogetherRow } from "../dto/insight.dto";

/** Every bought line that counts, in one household ($1). */
const BOUGHT = `
  bought AS (
    SELECT ti.item_id, ti.trip_id, ti.quantity, ti.unit, t.shopped_on, ti.created_at
      FROM shopping_trip_items ti JOIN shopping_trips t ON t.id = ti.trip_id AND t.deleted_at IS NULL WHERE t.household_id = $1 AND ti.voided_at IS NULL),
  latest AS (SELECT DISTINCT ON (item_id) item_id, quantity, unit FROM bought ORDER BY item_id, shopped_on DESC, created_at DESC)`;
const LAST = `lt.quantity::float8 AS "lastQuantity", lt.unit AS "lastUnit"`;

/** Read-only queries behind "You may need to buy". Nothing here is stored or guessed. */
export class SuggestionRepository {
  static Instance = new SuggestionRepository();
  private constructor() {}

  private sql<R>(query: string, params: unknown[]): Promise<R[]> {
    return AppDataSource.query(query, params) as Promise<R[]>;
  }

  /** Low or finished, and not on a list yet. */
  attention(householdId: string, limit: number): Promise<AttentionRow[]> {
    return this.sql(
      `WITH ${BOUGHT}
       SELECT i.id AS "itemId", i.name, c.name AS "categoryName", inv.status, EXTRACT(day FROM now() - inv.status_since)::int AS days, inv.quantity::float8 AS "stockQuantity", inv.unit AS "stockUnit", ${LAST}
         FROM household_inventories inv JOIN items i ON i.id = inv.item_id LEFT JOIN item_categories c ON c.id = i.category_id LEFT JOIN latest lt ON lt.item_id = i.id
        WHERE inv.household_id = $1 AND inv.deleted_at IS NULL AND inv.status <> 'in_stock' AND NOT ${ON_LIST_SQL}
        ORDER BY (inv.status = 'finished') DESC, inv.status_since LIMIT $2`,
      [householdId, limit],
    );
  }

  /** Bought on several days, not on a list, and not known to be in stock. */
  regular(householdId: string, minPurchases: number, limit: number): Promise<RegularRow[]> {
    return this.sql(
      `WITH ${BOUGHT}
       SELECT i.id AS "itemId", i.name, c.name AS "categoryName", array_agg(DISTINCT b.shopped_on::text ORDER BY b.shopped_on::text) AS dates, ${LAST}
         FROM bought b JOIN items i ON i.id = b.item_id AND i.deleted_at IS NULL LEFT JOIN item_categories c ON c.id = i.category_id JOIN latest lt ON lt.item_id = i.id
        WHERE NOT ${ON_LIST_SQL} AND NOT EXISTS (SELECT 1 FROM household_inventories inv WHERE inv.item_id = i.id AND inv.deleted_at IS NULL AND inv.status = 'in_stock')
        GROUP BY i.id, i.name, c.name, lt.quantity, lt.unit HAVING count(DISTINCT b.shopped_on) >= $2 ORDER BY count(DISTINCT b.shopped_on) DESC LIMIT $3`,
      [householdId, minPurchases, limit],
    );
  }

  /** Items that shared trips with something on this list, but aren't on it. */
  together(householdId: string, listId: string, minTogether: number, limit: number): Promise<TogetherRow[]> {
    return this.sql(
      `WITH ${BOUGHT},
       wanted AS (SELECT DISTINCT li.item_id FROM shopping_list_items li JOIN shopping_lists l ON l.id = li.list_id WHERE l.id = $2 AND l.household_id = $1 AND li.deleted_at IS NULL),
       totals AS (SELECT b.item_id, count(DISTINCT b.trip_id)::int AS total FROM bought b JOIN wanted w ON w.item_id = b.item_id GROUP BY b.item_id),
       pairs AS (SELECT a.item_id AS wanted_id, b.item_id, count(DISTINCT a.trip_id)::int AS together
                   FROM bought a JOIN wanted w ON w.item_id = a.item_id JOIN bought b ON b.trip_id = a.trip_id AND b.item_id <> a.item_id
                  WHERE b.item_id NOT IN (SELECT item_id FROM wanted) GROUP BY 1, 2 HAVING count(DISTINCT a.trip_id) >= $3)
       SELECT DISTINCT ON (i.id) i.id AS "itemId", i.name, c.name AS "categoryName", wi.name AS "withName", p.together, tt.total, ${LAST}
         FROM pairs p JOIN totals tt ON tt.item_id = p.wanted_id JOIN items i ON i.id = p.item_id AND i.deleted_at IS NULL JOIN items wi ON wi.id = p.wanted_id
         LEFT JOIN item_categories c ON c.id = i.category_id JOIN latest lt ON lt.item_id = i.id
        WHERE NOT ${ON_LIST_SQL} AND NOT EXISTS (SELECT 1 FROM household_inventories inv WHERE inv.item_id = i.id AND inv.deleted_at IS NULL AND inv.status = 'in_stock')
        ORDER BY i.id, p.together::float8 / tt.total DESC, p.together DESC LIMIT $4`,
      [householdId, listId, minTogether, limit],
    );
  }

  async tripCount(householdId: string): Promise<number> {
    return (await this.sql<{ n: number }>(`SELECT count(*)::int AS n FROM shopping_trips WHERE household_id = $1 AND deleted_at IS NULL`, [householdId]))[0].n;
  }

  /** What this household buys most, for filling in a new meal. */
  frequentIngredients(householdId: string, limit: number): Promise<FrequentIngredientDTO[]> {
    return this.sql(
      `WITH ${BOUGHT}
       SELECT i.id AS "itemId", i.name, lt.quantity::float8 AS quantity, lt.unit, count(DISTINCT b.trip_id)::int AS "timesBought"
         FROM bought b JOIN items i ON i.id = b.item_id AND i.deleted_at IS NULL JOIN latest lt ON lt.item_id = i.id LEFT JOIN item_categories c ON c.id = i.category_id
        WHERE c.name IS NULL OR c.name NOT IN ('Household Items', 'Toiletries', 'Baby & Kids')
        GROUP BY i.id, i.name, lt.quantity, lt.unit ORDER BY count(DISTINCT b.trip_id) DESC, i.name LIMIT $2`,
      [householdId, limit],
    );
  }
}
