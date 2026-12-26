import type { PageParams, Paginated } from "../../../shared/pagination/paginate";
import { BaseRepository, likePattern } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { MarketDTO } from "../dto/market.dto";
import { Market } from "../entities/market.entity";

export class MarketRepository extends BaseRepository<Market> {
  static Instance = new MarketRepository();
  private constructor() {
    super(Market);
  }

  findInHousehold(id: string, householdId: string, tx?: Tx): Promise<{ id: string; name: string } | null> {
    return this.repo(tx).findOne({ where: { id, householdId }, select: { id: true, name: true } });
  }

  /** UQ_markets_name. */
  findByKey(normalizedName: string, householdId: string): Promise<{ id: string; name: string } | null> {
    return this.repo().findOne({ where: { normalizedName, householdId }, select: { id: true, name: true } });
  }

  list(householdId: string, search: string | undefined, page: PageParams): Promise<Paginated<MarketDTO>> {
    const where = `m.household_id = $1 AND m.deleted_at IS NULL AND ($2::text IS NULL OR m.name ILIKE $2 OR m.location ILIKE $2)`;
    return this.page(
      `SELECT m.id, m.name, m.kind, m.location, m.description, COALESCE(s.trips, 0)::int AS "tripCount", COALESCE(s.spent, 0)::float8 AS "totalSpent", s.last AS "lastVisitedOn"
         FROM markets m LEFT JOIN LATERAL (
           SELECT count(DISTINCT t.id) AS trips, max(t.shopped_on) AS last, COALESCE(sum(ti.total_price) FILTER (WHERE ti.voided_at IS NULL), 0)
                  + (SELECT COALESCE(sum(sv.total_price), 0) FROM shopping_trip_services sv JOIN shopping_trips st ON st.id = sv.trip_id WHERE st.market_id = m.id AND st.deleted_at IS NULL) AS spent
             FROM shopping_trips t LEFT JOIN shopping_trip_items ti ON ti.trip_id = t.id WHERE t.market_id = m.id AND t.deleted_at IS NULL) s ON true
        WHERE ${where} ORDER BY s.last DESC NULLS LAST, m.name, m.id`,
      `SELECT count(*)::int AS n FROM markets m WHERE ${where}`,
      [householdId, search ? likePattern(search) : null],
      page,
    );
  }

  createMarket(data: Partial<Market>, tx?: Tx): Promise<{ id: string; name: string }> {
    return this.create(data, tx);
  }

  updateMarket(id: string, data: Partial<Pick<Market, "name" | "normalizedName" | "kind" | "location" | "description">>): Promise<void> {
    return this.update(id, data);
  }
}
