import { NOT_REPLENISHED_AFTER_DAYS } from "../../../config/constants";
import { convert, describeQuantity, round3, type Unit } from "../../../shared/domain/units";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import { CatalogueService } from "../../catalogue/services/catalogue.service";
import { NotificationService } from "../../notifications/services/notification.service";
import { stockStatus, worsened } from "../domain/stockRules";
import type { InventoryDTO, InventoryRecord, StockEvent } from "../dto/inventory.dto";
import { InventoryRepository, InventoryTransactionRepository } from "../repositories/inventory.repository";
import type { AddInventoryInput, AdjustInventoryInput, ListInventoryQuery, UpdateInventoryInput } from "../validators/inventory.schema";

type Who = Pick<Actor, "id" | "householdId">;
interface StockEntry {
  kind: StockEvent;
  note?: string | null;
  tripItemId?: string;
}

export class InventoryService {
  static Instance = new InventoryService();
  private constructor(
    private readonly inventory = InventoryRepository.Instance,
    private readonly history = InventoryTransactionRepository.Instance,
    private readonly catalogue = CatalogueService.Instance,
    private readonly notifications = NotificationService.Instance,
  ) {}

  list(actor: Actor, query: ListInventoryQuery) {
    return this.inventory.list(actor.householdId, query, query);
  }

  summary(actor: Actor) {
    return this.inventory.summary(actor.householdId);
  }

  async detail(actor: Actor, id: string): Promise<InventoryDTO> {
    const row = await this.inventory.detail(id, actor.householdId);
    if (!row) throw AppError.notFound("Household item not found");
    return row;
  }

  async transactions(actor: Actor, id: string, page: { page: number; limit: number }) {
    await this.detail(actor, id);
    return this.history.history(id, actor.householdId, page);
  }

  async add(actor: Actor, input: AddInventoryInput): Promise<InventoryDTO> {
    const id = await runInTransaction(async (tx) => {
      const [item] = await this.catalogue.resolve(actor, [input], tx);
      if (await this.inventory.lock({ itemId: item.id }, actor.householdId, tx)) {
        throw AppError.conflict(`${item.name} is already in your household stock. Update it there instead.`, [{ field: "name", message: "Already in your household stock" }]);
      }
      return this.start(actor, item, { quantity: input.quantity, unit: input.unit, minQuantity: input.minQuantity ?? null, note: input.note ?? null }, { kind: "initial" }, tx);
    });
    return this.detail(actor, id);
  }

  private async start(who: Who, item: { id: string; name: string }, v: { quantity: number; unit: Unit; minQuantity: number | null; note: string | null }, entry: StockEntry, tx: Tx): Promise<string> {
    const status = stockStatus(v.quantity, v.minQuantity, false);
    const row = await this.inventory.createInventory({ ...v, householdId: who.householdId, itemId: item.id, status, flaggedLow: false, statusSince: new Date(), lastRestockedAt: v.quantity > 0 ? new Date() : null, createdBy: who.id }, tx);
    await this.log(who, row, v.quantity, entry, tx);
    if (worsened(null, status)) await this.announce(row, item.name, tx);
    return row.id;
  }

  /** Every stock change goes through here: decide the status, save, log it, and notify if it got worse. */
  private async change(who: Who, row: InventoryRecord, next: Partial<Pick<InventoryRecord, "quantity" | "unit" | "minQuantity" | "flaggedLow" | "note">>, entry: StockEntry, tx: Tx): Promise<void> {
    const merged = { ...row, ...next };
    const status = stockStatus(merged.quantity, merged.minQuantity, merged.flaggedLow);
    const before = convert(row.quantity, row.unit, merged.unit);
    const delta = before === null ? 0 : round3(merged.quantity - before);
    const statusSince = status === row.status ? row.statusSince : new Date();
    const saved: InventoryRecord = { ...merged, status, statusSince, flaggedLow: status === "running_low" && merged.flaggedLow };
    await this.inventory.updateInventory(
      row.id,
      { quantity: saved.quantity, unit: saved.unit, minQuantity: saved.minQuantity, flaggedLow: saved.flaggedLow, note: saved.note, status, statusSince, ...(delta > 0 ? { lastRestockedAt: new Date() } : {}) },
      tx,
    );
    await this.log(who, saved, delta, entry, tx);
    if (worsened(row.status, status)) {
      const [item] = await this.catalogue.resolve(who, [{ itemId: row.itemId, unit: row.unit }], tx);
      await this.announce(saved, item.name, tx);
    }
  }

  private log(who: Who, row: InventoryRecord, quantityChange: number, entry: StockEntry, tx: Tx): Promise<void> {
    return this.history.append(
      {
        householdId: who.householdId,
        inventoryId: row.id,
        quantityChange,
        quantityAfter: row.quantity,
        unit: row.unit,
        statusAfter: row.status,
        createdBy: who.id,
        kind: entry.kind,
        note: entry.note ?? null,
        tripItemId: entry.tripItemId ?? null,
      },
      tx,
    );
  }

  /** Keyed on when the status began, so the same event can never be announced twice. */
  private announce(row: InventoryRecord, name: string, tx: Tx): Promise<void> {
    const finished = row.status === "finished";
    const type = finished ? "inventory.finished" : "inventory.running_low";
    const body = finished
      ? "Add it to your shopping list so you don't forget it."
      : `${describeQuantity(row.quantity, row.unit)} left${row.minQuantity === null ? "" : `. You like to keep more than ${describeQuantity(row.minQuantity, row.unit)}`}.`;
    return this.notifications.notify(
      { householdId: row.householdId, type, title: finished ? `${name} has finished` : `${name} is running low`, body, linkPath: `/inventory/${row.id}`, itemId: row.itemId, dedupeKey: `${type}:${row.id}:${row.statusSince.getTime()}` },
      tx,
    );
  }

  private async locked(actor: Who, id: string, tx: Tx): Promise<InventoryRecord> {
    const row = await this.inventory.lock({ id }, actor.householdId, tx);
    if (!row) throw AppError.notFound("Household item not found");
    return row;
  }

  /** Sets the record to exactly what the person says is there, which also settles any "almost finished" flag. */
  async update(actor: Actor, id: string, input: UpdateInventoryInput): Promise<InventoryDTO> {
    await runInTransaction(async (tx) => {
      const row = await this.locked(actor, id, tx);
      if (input.name !== undefined || input.categoryId !== undefined) await this.catalogue.updateItem(actor, row.itemId, { name: input.name, categoryId: input.categoryId }, tx);
      const { quantity, unit, minQuantity } = input;
      const note = input.note === undefined ? row.note : input.note;
      const sameStock = quantity === row.quantity && unit === row.unit;
      const stockChanged = !sameStock || minQuantity !== row.minQuantity;
      if (stockChanged) await this.change(actor, row, { quantity, unit, minQuantity, note, flaggedLow: sameStock ? row.flaggedLow : false }, { kind: "adjust" }, tx);
      else await this.inventory.updateInventory(id, { note }, tx);
    });
    return this.detail(actor, id);
  }

  async adjust(actor: Actor, id: string, input: AdjustInventoryInput): Promise<InventoryDTO> {
    await runInTransaction(async (tx) => {
      const row = await this.locked(actor, id, tx);
      const amount = this.inStockUnit(input.quantity, input.unit, row);
      const adding = input.mode === "add";
      const quantity = Math.max(0, round3(row.quantity + (adding ? amount : -amount)));
      await this.change(actor, row, { quantity, flaggedLow: adding ? false : row.flaggedLow }, { kind: adding ? "restock" : "use", note: input.note }, tx);
    });
    return this.detail(actor, id);
  }

  /** The two manual signals: "almost finished" leaves the amount alone, "finished" sets it to zero. */
  async flag(actor: Actor, id: string, status: "running_low" | "finished"): Promise<InventoryDTO> {
    await runInTransaction(async (tx) => {
      const row = await this.locked(actor, id, tx);
      if (row.status === status) return; // already so: nothing to record, nobody to notify again
      if (status === "finished") return this.change(actor, row, { quantity: 0, flaggedLow: false }, { kind: "finish" }, tx);
      if (row.status === "finished") throw AppError.conflict("This item has finished. Update the amount first if there is some left.");
      return this.change(actor, row, { flaggedLow: true }, { kind: "flag_low" }, tx);
    });
    return this.detail(actor, id);
  }

  async remove(actor: Actor, id: string): Promise<void> {
    await runInTransaction(async (tx) => {
      const row = await this.locked(actor, id, tx);
      await this.log(actor, row, 0, { kind: "remove" }, tx);
      await this.inventory.softDelete(id, tx);
    });
  }

  /** Puts a confirmed purchase into stock. Only called once the person says it came home. */
  async receive(who: Who, purchase: { itemId: string; itemName: string; quantity: number; unit: Unit; tripItemId: string }, tx: Tx): Promise<void> {
    const entry: StockEntry = { kind: "purchase", tripItemId: purchase.tripItemId };
    const row = await this.inventory.lock({ itemId: purchase.itemId }, who.householdId, tx);
    if (!row) {
      await this.start(who, { id: purchase.itemId, name: purchase.itemName }, { quantity: purchase.quantity, unit: purchase.unit, minQuantity: null, note: null }, entry, tx);
      return;
    }
    const amount = this.inStockUnit(purchase.quantity, purchase.unit, row, purchase.itemName);
    await this.change(who, row, { quantity: round3(row.quantity + amount), flaggedLow: false }, entry, tx);
  }

  /**
   * Moves stock for food that was cooked, and says how much of each item really moved. `amountFor` is given the stock's unit: above 0 takes out, below 0 puts back.
   * Items that aren't in stock are left alone, and using more than there is empties it. Always in the same order, so two cooks at once can't block each other.
   */
  async moveForFood(who: Who, itemIds: string[], amountFor: (itemId: string, unit: Unit) => number, food: string, tx: Tx): Promise<Map<string, { quantity: number; unit: Unit }>> {
    const moved = new Map<string, { quantity: number; unit: Unit }>();
    for (const itemId of [...new Set(itemIds)].sort()) {
      const row = await this.inventory.lock({ itemId }, who.householdId, tx);
      if (!row) continue;
      const quantity = Math.max(0, round3(row.quantity - amountFor(itemId, row.unit)));
      if (quantity === row.quantity) continue;
      const used = quantity < row.quantity;
      await this.change(who, row, { quantity }, used ? { kind: "use", note: `Cooked ${food}` } : { kind: "adjust", note: `Not used in ${food}` }, tx);
      moved.set(itemId, { quantity: round3(row.quantity - quantity), unit: row.unit });
    }
    return moved;
  }

  private inStockUnit(quantity: number, unit: Unit, row: InventoryRecord, name = "This item"): number {
    const amount = convert(quantity, unit, row.unit);
    if (amount === null) throw AppError.unprocessable(`${name} is kept in ${row.unit} at home. Enter how much that is in ${row.unit}.`, [{ field: "quantity", message: `Enter the amount in ${row.unit}` }]);
    return amount;
  }

  /** Job: one follow-up per finished item that nobody has replaced or listed. */
  async remindNotReplenished(): Promise<{ notified: number }> {
    const rows = await this.inventory.notReplenished(NOT_REPLENISHED_AFTER_DAYS, 200);
    await runInTransaction(async (tx) => {
      for (const r of rows) {
        await this.notifications.notify(
          {
            householdId: r.householdId,
            type: "inventory.not_replenished",
            title: `${r.name} still needs replacing`,
            body: `It finished ${r.days} days ago and isn't on a shopping list.`,
            linkPath: `/inventory/${r.id}`,
            itemId: r.itemId,
            dedupeKey: `inventory.not_replenished:${r.id}:${r.since}`,
          },
          tx,
        );
      }
    });
    return { notified: rows.length };
  }
}
