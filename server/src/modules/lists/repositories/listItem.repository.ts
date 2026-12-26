import { In, IsNull } from "typeorm";
import { MAX_LIST_ITEMS } from "../../../config/constants";
import type { Unit } from "../../../shared/domain/units";
import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import { LAST_PURCHASE_SQL, LAST_REVIEW_SQL, STOCK_SQL } from "../../catalogue/repositories/item.repository";
import type { ListItemDTO, Priority, Source } from "../dto/list.dto";
import { ShoppingListItem } from "../entities/shoppingListItem.entity";

export interface PendingLine {
  id: string;
  itemId: string;
  quantity: number;
  unit: Unit;
  priority: Priority;
}
export interface PurchasedLine {
  itemId: string;
  itemName: string;
  quantity: number;
  unit: Unit;
  totalPrice: number | null;
}
export interface StaleGroup {
  listId: string;
  listName: string;
  householdId: string;
  itemIds: string[];
  names: string[];
  days: number;
}

export class ListItemRepository extends BaseRepository<ShoppingListItem> {
  static Instance = new ListItemRepository();
  private constructor() {
    super(ShoppingListItem);
  }

  forList(listId: string): Promise<ListItemDTO[]> {
    return this.sql(
      `SELECT li.id, li.item_id AS "itemId", i.name, i.category_id AS "categoryId", c.name AS "categoryName", li.quantity::float8 AS quantity, li.unit, li.priority, li.source, li.note,
              li.purchased_at AS "purchasedAt", li.purchased_quantity::float8 AS "purchasedQuantity", li.purchased_unit AS "purchasedUnit", li.total_price::float8 AS "totalPrice", li.created_at AS "createdAt",
              ${STOCK_SQL} AS stock, ${LAST_PURCHASE_SQL} AS "lastPurchase", ${LAST_REVIEW_SQL} AS "lastReview"
         FROM shopping_list_items li JOIN items i ON i.id = li.item_id LEFT JOIN item_categories c ON c.id = i.category_id
        WHERE li.list_id = $1 AND li.deleted_at IS NULL
        ORDER BY CASE li.priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END, c.sort_order NULLS LAST, i.name, li.id LIMIT $2`,
      [listId, MAX_LIST_ITEMS],
    );
  }

  pending(listId: string, itemIds: string[], tx: Tx): Promise<PendingLine[]> {
    return this.repo(tx).find({ where: { listId, itemId: In(itemIds), purchasedAt: IsNull() }, order: { createdAt: "ASC" }, take: MAX_LIST_ITEMS }) as Promise<PendingLine[]>;
  }

  countIn(listId: string, tx: Tx): Promise<number> {
    return this.repo(tx).count({ where: { listId } });
  }

  async addLine(data: { listId: string; itemId: string; quantity: number; unit: Unit; priority: Priority; source: Source; note: string | null }, tx: Tx): Promise<PendingLine> {
    return (await this.create(data, tx)) as unknown as PendingLine;
  }

  lockLine(id: string, listId: string, tx: Tx): Promise<ShoppingListItem | null> {
    return this.repo(tx).findOne({ where: { id, listId }, lock: { mode: "pessimistic_write" } });
  }

  updateLine(id: string, data: Partial<Omit<ShoppingListItem, "list" | "item">>, tx?: Tx): Promise<void> {
    return this.update(id, data, tx);
  }

  purchased(listId: string, tx: Tx): Promise<PurchasedLine[]> {
    return this.sql(
      `SELECT li.item_id AS "itemId", i.name AS "itemName", li.purchased_quantity::float8 AS quantity, li.purchased_unit AS unit, li.total_price::float8 AS "totalPrice"
         FROM shopping_list_items li JOIN items i ON i.id = li.item_id WHERE li.list_id = $1 AND li.purchased_at IS NOT NULL AND li.deleted_at IS NULL ORDER BY li.purchased_at, li.id`,
      [listId],
      tx,
    );
  }

  /** Moves what wasn't bought to another list and returns how many lines moved. */
  async movePending(fromListId: string, toListId: string, tx: Tx): Promise<number> {
    return (await this.repo(tx).update({ listId: fromListId, purchasedAt: IsNull() }, { listId: toListId })).affected ?? 0;
  }

  countPending(listId: string, tx: Tx): Promise<number> {
    return this.repo(tx).count({ where: { listId, purchasedAt: IsNull() } });
  }

  /** Items that have just passed their household's waiting limit, grouped by list. IDX_shopping_list_items_stale. */
  stale(limit: number): Promise<StaleGroup[]> {
    return this.sql(
      `SELECT l.id AS "listId", l.name AS "listName", l.household_id AS "householdId", s.days, array_agg(li.id) AS "itemIds", array_agg(i.name ORDER BY i.name) AS names
         FROM shopping_list_items li JOIN shopping_lists l ON l.id = li.list_id AND l.status = 'active' AND l.deleted_at IS NULL JOIN items i ON i.id = li.item_id
         JOIN LATERAL (SELECT min(u.stale_list_days)::int AS days FROM users u WHERE (u.sample_household_id = l.household_id OR EXISTS (SELECT 1 FROM household_members m WHERE m.user_id = u.id AND m.household_id = l.household_id)) AND u.deleted_at IS NULL) s ON true
        WHERE li.purchased_at IS NULL AND li.stale_notified_at IS NULL AND li.deleted_at IS NULL AND li.created_at < now() - make_interval(days => s.days)
        GROUP BY l.id, l.name, l.household_id, s.days LIMIT $1`,
      [limit],
    );
  }

  async markStaleNotified(ids: string[], tx: Tx): Promise<void> {
    await this.repo(tx).update({ id: In(ids) }, { staleNotifiedAt: new Date() });
  }
}
