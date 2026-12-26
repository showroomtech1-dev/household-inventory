import type { PageParams, Paginated } from "../../../shared/pagination/paginate";
import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { ListRecord, ListSummaryDTO } from "../dto/list.dto";
import { ShoppingList } from "../entities/shoppingList.entity";

const SELECT = `
  SELECT l.id, l.name, l.status, l.planned_for AS "plannedFor", l.notes, l.market_id AS "marketId", m.name AS "marketName", c.n AS "itemCount", c.done AS "purchasedCount", c.spent,
         (SELECT t.id FROM shopping_trips t WHERE t.shopping_list_id = l.id AND t.deleted_at IS NULL) AS "tripId", l.created_at AS "createdAt", l.completed_at AS "completedAt"
    FROM shopping_lists l LEFT JOIN markets m ON m.id = l.market_id
   CROSS JOIN LATERAL (SELECT count(*)::int AS n, count(purchased_at)::int AS done, COALESCE(sum(total_price), 0)::float8 AS spent FROM shopping_list_items li WHERE li.list_id = l.id AND li.deleted_at IS NULL) c`;

export class ListRepository extends BaseRepository<ShoppingList> {
  static Instance = new ListRepository();
  private constructor() {
    super(ShoppingList);
  }

  findInHousehold(id: string, householdId: string, tx?: Tx): Promise<ListRecord | null> {
    return this.repo(tx).findOne({ where: { id, householdId } }) as Promise<ListRecord | null>;
  }

  lock(id: string, householdId: string, tx: Tx): Promise<ListRecord | null> {
    return this.repo(tx).findOne({ where: { id, householdId }, lock: { mode: "pessimistic_write" } }) as Promise<ListRecord | null>;
  }

  /** shopping_lists(household_id, status, created_at) */
  lockCurrent(householdId: string, tx: Tx): Promise<ListRecord | null> {
    return this.repo(tx).findOne({ where: { householdId, status: "active" }, order: { createdAt: "DESC" }, lock: { mode: "pessimistic_write" } }) as Promise<ListRecord | null>;
  }

  list(householdId: string, status: string, page: PageParams): Promise<Paginated<ListSummaryDTO>> {
    const where = `l.household_id = $1 AND l.status = $2 AND l.deleted_at IS NULL`;
    return this.page(`${SELECT} WHERE ${where} ORDER BY l.created_at DESC, l.id`, `SELECT count(*)::int AS n FROM shopping_lists l WHERE ${where}`, [householdId, status], page);
  }

  async summary(id: string, householdId: string): Promise<ListSummaryDTO | null> {
    const [row] = await this.sql<ListSummaryDTO>(`${SELECT} WHERE l.id = $1 AND l.household_id = $2 AND l.deleted_at IS NULL`, [id, householdId]);
    return row ?? null;
  }

  createList(data: { householdId: string; name: string; marketId?: string | null; plannedFor?: string | null; notes?: string | null; createdBy: string }, tx?: Tx): Promise<ListRecord> {
    return this.create(data, tx) as Promise<ListRecord>;
  }

  updateList(id: string, data: Partial<Pick<ShoppingList, "name" | "marketId" | "plannedFor" | "notes" | "status" | "completedAt">>, tx?: Tx): Promise<void> {
    return this.update(id, data, tx);
  }
}
