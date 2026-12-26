import type { PageParams, Paginated } from "../../../shared/pagination/paginate";
import { BaseRepository, likePattern } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import { LAST_PURCHASE_SQL } from "../../catalogue/repositories/item.repository";
import type { InventoryDTO, InventoryRecord, InventorySummary, StockTransactionDTO } from "../dto/inventory.dto";
import { HouseholdInventory } from "../entities/householdInventory.entity";
import { InventoryTransaction } from "../entities/inventoryTransaction.entity";

/** Is item `i` waiting on an active shopping list? */
export const ON_LIST_SQL = `EXISTS (
  SELECT 1 FROM shopping_list_items li JOIN shopping_lists l ON l.id = li.list_id
   WHERE li.item_id = i.id AND li.purchased_at IS NULL AND li.deleted_at IS NULL AND l.status = 'active' AND l.deleted_at IS NULL)`;

const SELECT = `
  SELECT inv.id, inv.item_id AS "itemId", i.name, i.category_id AS "categoryId", c.name AS "categoryName", inv.quantity::float8 AS quantity, inv.unit,
         inv.min_quantity::float8 AS "minQuantity", inv.status, inv.flagged_low AS "flaggedLow", inv.status_since AS "statusSince",
         inv.last_restocked_at AS "lastRestockedAt", inv.note, ${ON_LIST_SQL} AS "onList", ${LAST_PURCHASE_SQL} AS "lastPurchase"
    FROM household_inventories inv JOIN items i ON i.id = inv.item_id LEFT JOIN item_categories c ON c.id = i.category_id`;

export class InventoryRepository extends BaseRepository<HouseholdInventory> {
  static Instance = new InventoryRepository();
  private constructor() {
    super(HouseholdInventory);
  }

  list(householdId: string, f: { status?: string; categoryId?: string; search?: string }, page: PageParams): Promise<Paginated<InventoryDTO>> {
    const where = `inv.household_id = $1 AND inv.deleted_at IS NULL AND ($2::text IS NULL OR inv.status = $2) AND ($3::uuid IS NULL OR i.category_id = $3) AND ($4::text IS NULL OR i.name ILIKE $4)`;
    return this.page(
      `${SELECT} WHERE ${where} ORDER BY CASE inv.status WHEN 'finished' THEN 0 WHEN 'running_low' THEN 1 ELSE 2 END, i.name, inv.id`,
      `SELECT count(*)::int AS n FROM household_inventories inv JOIN items i ON i.id = inv.item_id WHERE ${where}`,
      [householdId, f.status ?? null, f.categoryId ?? null, f.search ? likePattern(f.search) : null],
      page,
    );
  }

  async detail(id: string, householdId: string): Promise<InventoryDTO | null> {
    const [row] = await this.sql<InventoryDTO>(`${SELECT} WHERE inv.id = $1 AND inv.household_id = $2 AND inv.deleted_at IS NULL`, [id, householdId]);
    return row ?? null;
  }

  async summary(householdId: string): Promise<InventorySummary> {
    const [row] = await this.sql<InventorySummary>(
      `SELECT count(*)::int AS total, count(*) FILTER (WHERE status = 'in_stock')::int AS "inStock", count(*) FILTER (WHERE status = 'running_low')::int AS "runningLow",
              count(*) FILTER (WHERE status = 'finished')::int AS finished FROM household_inventories WHERE household_id = $1 AND deleted_at IS NULL`,
      [householdId],
    );
    return row;
  }

  lock(where: { id: string } | { itemId: string }, householdId: string, tx: Tx): Promise<InventoryRecord | null> {
    return this.repo(tx).findOne({ where: { ...where, householdId }, lock: { mode: "pessimistic_write" } }) as Promise<InventoryRecord | null>;
  }

  /** Current stock of several items, for meal planning. */
  stockOf(itemIds: string[], householdId: string, tx?: Tx): Promise<Pick<InventoryRecord, "itemId" | "quantity" | "unit" | "status">[]> {
    return this.sql(`SELECT item_id AS "itemId", quantity::float8 AS quantity, unit, status FROM household_inventories WHERE household_id = $1 AND item_id = ANY($2) AND deleted_at IS NULL`, [householdId, itemIds], tx);
  }

  createInventory(data: Partial<InventoryRecord> & { createdBy: string; lastRestockedAt: Date | null }, tx: Tx): Promise<InventoryRecord> {
    return this.create(data, tx) as Promise<InventoryRecord>;
  }

  updateInventory(id: string, data: Partial<InventoryRecord> & { lastRestockedAt?: Date }, tx: Tx): Promise<void> {
    return this.update(id, data, tx);
  }

  /** Finished a while ago, not on any list, and not yet followed up for this occasion. */
  notReplenished(days: number, limit: number): Promise<{ id: string; householdId: string; itemId: string; name: string; days: number; since: string }[]> {
    return this.sql(
      `SELECT inv.id, inv.household_id AS "householdId", inv.item_id AS "itemId", i.name, EXTRACT(day FROM now() - inv.status_since)::int AS days, floor(EXTRACT(epoch FROM inv.status_since))::bigint::text AS since
         FROM household_inventories inv JOIN items i ON i.id = inv.item_id
        WHERE inv.status = 'finished' AND inv.deleted_at IS NULL AND inv.status_since < now() - make_interval(days => $1) AND NOT ${ON_LIST_SQL}
          AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.household_id = inv.household_id AND n.item_id = inv.item_id AND n.type = 'inventory.not_replenished' AND n.created_at > inv.status_since)
        ORDER BY inv.status_since LIMIT $2`,
      [days, limit],
    );
  }
}

export class InventoryTransactionRepository extends BaseRepository<InventoryTransaction> {
  static Instance = new InventoryTransactionRepository();
  private constructor() {
    super(InventoryTransaction);
  }

  async append(data: Partial<InventoryTransaction>, tx: Tx): Promise<void> {
    await this.create(data, tx);
  }

  /** inventory_transactions(inventory_id, created_at) */
  history(inventoryId: string, householdId: string, page: PageParams): Promise<Paginated<StockTransactionDTO>> {
    const where = `x.inventory_id = $1 AND x.household_id = $2`;
    return this.page(
      `SELECT x.id, x.kind, x.quantity_change::float8 AS "quantityChange", x.quantity_after::float8 AS "quantityAfter", x.unit, x.status_after AS "statusAfter", x.note,
              t.id AS "tripId", t.market_name AS "marketName", x.created_at AS "createdAt"
         FROM inventory_transactions x LEFT JOIN shopping_trip_items ti ON ti.id = x.trip_item_id LEFT JOIN shopping_trips t ON t.id = ti.trip_id
        WHERE ${where} ORDER BY x.created_at DESC, x.id`,
      `SELECT count(*)::int AS n FROM inventory_transactions x WHERE ${where}`,
      [inventoryId, householdId],
      page,
    );
  }
}
