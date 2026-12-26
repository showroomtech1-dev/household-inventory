import { In, IsNull } from "typeorm";
import type { PageParams, Paginated } from "../../../shared/pagination/paginate";
import { BaseRepository, likePattern } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { PricePoint, PriceSummaryDTO } from "../dto/price.dto";
import { PriceHistory } from "../entities/priceHistory.entity";

/** One row per item and base unit, with its latest and previous price side by side. Uses IDX_price_history_item. */
const SUMMARY = `
  WITH ranked AS (
    SELECT p.*, row_number() OVER (PARTITION BY p.item_id, p.base_unit ORDER BY p.purchased_on DESC, p.recorded_at DESC, p.id) AS rn
      FROM price_history p WHERE p.household_id = $1 AND p.superseded_at IS NULL),
  s AS (
    SELECT item_id, base_unit, count(*)::int AS records, min(base_unit_price)::float8 AS lowest, max(base_unit_price)::float8 AS highest, avg(base_unit_price)::float8 AS average,
           max(base_unit_price) FILTER (WHERE rn = 1)::float8 AS latest, max(base_unit_price) FILTER (WHERE rn = 2)::float8 AS previous,
           max(purchased_on) AS purchased_on, (array_agg(market_id) FILTER (WHERE rn = 1))[1] AS market_id
      FROM ranked GROUP BY item_id, base_unit)`;
const COLUMNS = `
  SELECT s.item_id AS "itemId", i.name, c.name AS "categoryName", s.base_unit AS "baseUnit", s.records, s.latest, s.previous, s.lowest, s.highest, s.average, m.name AS "marketName", s.purchased_on AS "purchasedOn"
    FROM s JOIN items i ON i.id = s.item_id JOIN markets m ON m.id = s.market_id LEFT JOIN item_categories c ON c.id = i.category_id`;
const PCT = `(s.latest - s.previous) / NULLIF(s.previous, 0)`;
const ORDER: Record<string, string> = { recent: `s.purchased_on DESC, i.name`, name: `i.name`, increase: `${PCT} DESC NULLS LAST, i.name`, decrease: `${PCT} ASC NULLS LAST, i.name` };

type SummaryRow = Omit<PriceSummaryDTO, "change">;

export class PriceRepository extends BaseRepository<PriceHistory> {
  static Instance = new PriceRepository();
  private constructor() {
    super(PriceHistory);
  }

  async append(rows: Partial<PriceHistory>[], tx: Tx): Promise<void> {
    await this.createMany(rows, tx);
  }

  /** Retires the live prices of these lines and returns when each was first recorded. Nothing is deleted. */
  async supersede(tripItemIds: string[], tx: Tx): Promise<Map<string, Date>> {
    const live = await this.repo(tx).find({ where: { tripItemId: In(tripItemIds), supersededAt: IsNull() }, select: { id: true, tripItemId: true, recordedAt: true }, take: tripItemIds.length });
    if (live.length) await this.repo(tx).update({ id: In(live.map((p) => p.id)) }, { supersededAt: new Date() });
    return new Map(live.map((p) => [p.tripItemId, p.recordedAt]));
  }

  list(householdId: string, f: { search?: string; categoryId?: string; sort: string }, page: PageParams): Promise<Paginated<SummaryRow>> {
    const where = `($2::text IS NULL OR i.name ILIKE $2) AND ($3::uuid IS NULL OR i.category_id = $3)`;
    return this.page(
      `${SUMMARY} ${COLUMNS} WHERE ${where} ORDER BY ${ORDER[f.sort] ?? ORDER.recent}, s.item_id, s.base_unit`,
      `SELECT count(*)::int AS n FROM (SELECT DISTINCT p.item_id, p.base_unit FROM price_history p JOIN items i ON i.id = p.item_id WHERE p.household_id = $1 AND p.superseded_at IS NULL AND ${where}) x`,
      [householdId, f.search ? likePattern(f.search) : null, f.categoryId ?? null],
      page,
    );
  }

  /** Items whose latest price differs from the one before it. */
  changes(householdId: string, f: { since: string; increasesOnly: boolean; limit: number }): Promise<SummaryRow[]> {
    return this.sql(
      `${SUMMARY} ${COLUMNS} WHERE s.previous IS NOT NULL AND s.latest <> s.previous AND s.purchased_on >= $2 AND (NOT $3::boolean OR s.latest > s.previous)
        ORDER BY ${f.increasesOnly ? `${PCT} DESC NULLS LAST` : `s.purchased_on DESC, abs(${PCT}) DESC NULLS LAST`}, i.name LIMIT $4`,
      [householdId, f.since, f.increasesOnly, f.limit],
    );
  }

  /** The most recent 500 prices of one item, oldest first. */
  points(householdId: string, itemId: string): Promise<PricePoint[]> {
    return this.sql(
      `SELECT * FROM (
         SELECT p.id, p.purchased_on AS "purchasedOn", p.market_id AS "marketId", m.name AS "marketName", p.quantity::float8 AS quantity, p.unit, p.total_price::float8 AS "totalPrice",
                p.base_unit AS "baseUnit", p.base_unit_price::float8 AS "baseUnitPrice", ti.trip_id AS "tripId", p.recorded_at AS "recordedAt"
           FROM price_history p JOIN markets m ON m.id = p.market_id JOIN shopping_trip_items ti ON ti.id = p.trip_item_id
          WHERE p.household_id = $1 AND p.item_id = $2 AND p.superseded_at IS NULL ORDER BY p.purchased_on DESC, p.recorded_at DESC, p.id LIMIT 500) x
        ORDER BY "purchasedOn", "recordedAt", id`,
      [householdId, itemId],
    );
  }

  async itemHeader(householdId: string, itemId: string): Promise<{ name: string; categoryName: string | null } | null> {
    const [row] = await this.sql<{ name: string; categoryName: string | null }>(
      `SELECT i.name, c.name AS "categoryName" FROM items i LEFT JOIN item_categories c ON c.id = i.category_id WHERE i.id = $1 AND i.household_id = $2 AND i.deleted_at IS NULL`,
      [itemId, householdId],
    );
    return row ?? null;
  }
}
