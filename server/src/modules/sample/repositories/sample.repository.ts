import type { EntityTarget, ObjectLiteral } from "typeorm";
import type { QueryDeepPartialEntity } from "typeorm/query-builder/QueryPartialEntity";
import type { Tx } from "../../../shared/repositories/transaction";
import { HouseholdInventory } from "../../inventory/entities/householdInventory.entity";
import { InventoryTransaction } from "../../inventory/entities/inventoryTransaction.entity";
import { ShoppingList } from "../../lists/entities/shoppingList.entity";
import { ShoppingListItem } from "../../lists/entities/shoppingListItem.entity";
import { Market } from "../../markets/entities/market.entity";
import { PriceHistory } from "../../prices/entities/priceHistory.entity";
import { ShoppingTrip } from "../../trips/entities/shoppingTrip.entity";
import { ShoppingTripItem } from "../../trips/entities/shoppingTripItem.entity";

export interface SampleRows {
  markets: Partial<Market>[];
  trips: Partial<ShoppingTrip>[];
  tripItems: Partial<ShoppingTripItem>[];
  prices: Partial<PriceHistory>[];
  stock: Partial<HouseholdInventory>[];
  stockHistory: Partial<InventoryTransaction>[];
  list: Partial<ShoppingList>;
  listItems: Partial<ShoppingListItem>[];
}

/** Writes a whole sample household in a handful of bulk inserts. */
export class SampleRepository {
  static Instance = new SampleRepository();
  private constructor() {}

  async insertAll(rows: SampleRows, tx: Tx): Promise<void> {
    const add = <T extends ObjectLiteral>(entity: EntityTarget<T>, data: Partial<T>[]) => tx.getRepository(entity).insert(data as QueryDeepPartialEntity<T>[]);
    await add(Market, rows.markets);
    await add(ShoppingTrip, rows.trips);
    await add(ShoppingTripItem, rows.tripItems);
    await add(PriceHistory, rows.prices);
    await add(HouseholdInventory, rows.stock);
    await add(InventoryTransaction, rows.stockHistory);
    await add(ShoppingList, [rows.list]);
    await add(ShoppingListItem, rows.listItems);
  }
}
