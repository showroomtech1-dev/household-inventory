import { AppDataSource } from "../../../infrastructure/database/dataSource";
import type { ReportDTO } from "../dto/insight.dto";

export interface ReportFilter {
  householdId: string;
  from: string;
  to: string;
  marketId?: string;
  categoryId?: string;
}

/**
 * The lines every report is built from: $1 household, $2–$3 dates, $4 market, $5 category.
 * Services such as grinding are lines without an item: they count as spending, but aren't things that were bought.
 */
const LINES = `
  WITH lines AS (
    SELECT ti.item_id, i.name AS item_name, i.category_id, ti.total_price, ti.trip_id, t.shopped_on, t.market_id
      FROM shopping_trips t JOIN shopping_trip_items ti ON ti.trip_id = t.id AND ti.voided_at IS NULL JOIN items i ON i.id = ti.item_id
     WHERE t.household_id = $1 AND t.deleted_at IS NULL AND t.shopped_on BETWEEN $2 AND $3 AND ($4::uuid IS NULL OR t.market_id = $4) AND ($5::uuid IS NULL OR i.category_id = $5)
    UNION ALL
    SELECT NULL, s.name, NULL, s.total_price, s.trip_id, t.shopped_on, t.market_id
      FROM shopping_trips t JOIN shopping_trip_services s ON s.trip_id = t.id
     WHERE t.household_id = $1 AND t.deleted_at IS NULL AND t.shopped_on BETWEEN $2 AND $3 AND ($4::uuid IS NULL OR t.market_id = $4) AND $5::uuid IS NULL)`;
const TOP = 8;

export class ReportRepository {
  static Instance = new ReportRepository();
  private constructor() {}

  private lines<R>(select: string, f: ReportFilter): Promise<R[]> {
    return AppDataSource.query(`${LINES} ${select}`, [f.householdId, f.from, f.to, f.marketId ?? null, f.categoryId ?? null]) as Promise<R[]>;
  }

  async totals(f: ReportFilter): Promise<Omit<ReportDTO["totals"], "averagePerTrip">> {
    const [row] = await this.lines<Omit<ReportDTO["totals"], "averagePerTrip">>(
      `SELECT COALESCE(sum(total_price), 0)::float8 AS spent, count(DISTINCT trip_id)::int AS trips, count(item_id)::int AS items, (count(item_id) FILTER (WHERE total_price IS NULL))::int AS unpriced FROM lines`,
      f,
    );
    return row;
  }

  /** Every month in the range, including the empty ones, so the trend has no gaps. */
  monthly(f: ReportFilter): Promise<ReportDTO["monthly"]> {
    return this.lines(
      `SELECT to_char(m, 'YYYY-MM') AS month, COALESCE(sum(l.total_price), 0)::float8 AS spent, count(DISTINCT l.trip_id)::int AS trips
         FROM generate_series(date_trunc('month', $2::date::timestamp), date_trunc('month', $3::date::timestamp), interval '1 month') m LEFT JOIN lines l ON date_trunc('month', l.shopped_on::timestamp) = m
        GROUP BY m ORDER BY m LIMIT 60`,
      f,
    );
  }

  byCategory(f: ReportFilter): Promise<ReportDTO["byCategory"]> {
    return this.lines(
      `SELECT CASE WHEN l.item_id IS NULL THEN 'Grinding and services' ELSE COALESCE(c.name, 'Uncategorised') END AS name, sum(l.total_price)::float8 AS spent FROM lines l LEFT JOIN item_categories c ON c.id = l.category_id
        WHERE l.total_price > 0 GROUP BY 1 ORDER BY 2 DESC LIMIT 20`,
      f,
    );
  }

  frequentItems(f: ReportFilter): Promise<ReportDTO["frequentItems"]> {
    return this.lines(`SELECT item_id AS "itemId", item_name AS name, count(DISTINCT trip_id)::int AS times FROM lines WHERE item_id IS NOT NULL GROUP BY 1, 2 ORDER BY 3 DESC, 2 LIMIT ${TOP}`, f);
  }

  expensiveItems(f: ReportFilter): Promise<ReportDTO["expensiveItems"]> {
    return this.lines(
      `SELECT item_id AS "itemId", item_name AS name, sum(total_price)::float8 AS spent, count(DISTINCT trip_id)::int AS times FROM lines WHERE item_id IS NOT NULL AND total_price > 0 GROUP BY 1, 2 ORDER BY 3 DESC, 2 LIMIT ${TOP}`,
      f,
    );
  }

  markets(f: ReportFilter): Promise<ReportDTO["markets"]> {
    return this.lines(
      `SELECT l.market_id AS "marketId", m.name, count(DISTINCT l.trip_id)::int AS trips, COALESCE(sum(l.total_price), 0)::float8 AS spent FROM lines l JOIN markets m ON m.id = l.market_id GROUP BY 1, 2 ORDER BY 3 DESC, 4 DESC LIMIT ${TOP}`,
      f,
    );
  }

  /** How often each item ran out, from the stock history. Markets don't apply here. */
  finishedItems(f: ReportFilter, timeZone: string): Promise<ReportDTO["finishedItems"]> {
    return AppDataSource.query(
      `SELECT i.id AS "itemId", i.name, count(*)::int AS times
         FROM (SELECT x.*, lag(x.status_after) OVER (PARTITION BY x.inventory_id ORDER BY x.created_at, x.id) AS before FROM inventory_transactions x WHERE x.household_id = $1) x
         JOIN household_inventories inv ON inv.id = x.inventory_id JOIN items i ON i.id = inv.item_id
        WHERE x.status_after = 'finished' AND x.before IS DISTINCT FROM 'finished' AND x.kind <> 'remove' AND (x.created_at AT TIME ZONE $5)::date BETWEEN $2 AND $3 AND ($4::uuid IS NULL OR i.category_id = $4)
        GROUP BY 1, 2 ORDER BY 3 DESC, 2 LIMIT ${TOP}`,
      [f.householdId, f.from, f.to, f.categoryId ?? null, timeZone],
    ) as Promise<ReportDTO["finishedItems"]>;
  }
}
