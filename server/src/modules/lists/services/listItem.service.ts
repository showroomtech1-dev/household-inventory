import { MAX_LIST_ITEMS } from "../../../config/constants";
import { compatible, convert, type Unit } from "../../../shared/domain/units";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import { todayIn } from "../../../shared/utils/dates";
import { CatalogueService } from "../../catalogue/services/catalogue.service";
import { mergeDecision } from "../domain/mergeRules";
import type { AddItemsResult, ListRecord } from "../dto/list.dto";
import { ListRepository } from "../repositories/list.repository";
import { ListItemRepository, type PendingLine } from "../repositories/listItem.repository";
import type { AddListItemInput, PurchaseInput, UpdateListItemInput } from "../validators/list.schema";

type Target = { listId?: string } | { create: { name?: string; plannedFor?: string } };
type NewLine = Pick<AddListItemInput, "itemId" | "name" | "categoryId" | "quantity" | "unit" | "priority" | "source" | "note">;

/** Lines on a shopping list. Every write locks the list first, so two people adding the same thing can't create it twice. */
export class ListItemService {
  static Instance = new ListItemService();
  private constructor(
    private readonly lists = ListRepository.Instance,
    private readonly lines = ListItemRepository.Instance,
    private readonly catalogue = CatalogueService.Instance,
  ) {}

  defaultName(actor: Actor): string {
    const today = new Date(`${todayIn(actor.timeZone)}T12:00:00Z`);
    return `Shopping, ${today.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}`;
  }

  async lockActive(actor: Actor, listId: string, tx: Tx): Promise<ListRecord> {
    const list = await this.lists.lock(listId, actor.householdId, tx);
    if (!list) throw AppError.notFound("Shopping list not found");
    if (list.status !== "active") throw AppError.conflict("This shopping list is finished, so it can't be changed");
    return list;
  }

  private async target(actor: Actor, target: Target, tx: Tx): Promise<{ id: string }> {
    if ("create" in target) return this.lists.createList({ householdId: actor.householdId, createdBy: actor.id, name: target.create.name ?? this.defaultName(actor), plannedFor: target.create.plannedFor }, tx);
    if (target.listId) return this.lockActive(actor, target.listId, tx);
    return (await this.lists.lockCurrent(actor.householdId, tx)) ?? this.lists.createList({ householdId: actor.householdId, createdBy: actor.id, name: this.defaultName(actor) }, tx);
  }

  add(actor: Actor, listId: string, items: NewLine[]): Promise<AddItemsResult> {
    return runInTransaction((tx) => this.addWithin(actor, { listId: listId === "current" ? undefined : listId }, items, tx));
  }

  async addWithin(actor: Actor, target: Target, items: NewLine[], tx: Tx): Promise<AddItemsResult> {
    const list = await this.target(actor, target, tx);
    const resolved = await this.catalogue.resolve(actor, items, tx);
    const pending = Map.groupBy(
      await this.lines.pending(
        list.id,
        resolved.map((i) => i.id),
        tx,
      ),
      (l) => l.itemId,
    );
    let room = MAX_LIST_ITEMS - (await this.lines.countIn(list.id, tx));
    const result: AddItemsResult = { listId: list.id, added: 0, merged: 0, skipped: 0 };

    for (const [i, line] of items.entries()) {
      const itemId = resolved[i].id;
      const existing: PendingLine[] = pending.get(itemId) ?? [];
      const { index, decision } = mergeDecision(existing, line, line.source);
      if (decision.action === "skip") result.skipped++;
      else if (decision.action === "merge") {
        const { quantity, unit, priority } = decision;
        await this.lines.updateLine(existing[index].id, { quantity, unit, priority, ...(line.note ? { note: line.note } : {}) }, tx);
        Object.assign(existing[index], { quantity, unit, priority });
        result.merged++;
      } else {
        if (room-- <= 0) throw AppError.unprocessable(`A shopping list can hold ${MAX_LIST_ITEMS} items. Start another list for the rest.`);
        const added = await this.lines.addLine({ listId: list.id, itemId, quantity: line.quantity, unit: line.unit, priority: line.priority, source: line.source, note: line.note ?? null }, tx);
        pending.set(itemId, [...existing, added]);
        result.added++;
      }
    }
    return result;
  }

  private async withLine<T>(actor: Actor, listId: string, lineId: string, work: (line: NonNullable<Awaited<ReturnType<ListItemRepository["lockLine"]>>>, tx: Tx) => Promise<T>): Promise<T> {
    return runInTransaction(async (tx) => {
      await this.lockActive(actor, listId, tx);
      const line = await this.lines.lockLine(lineId, listId, tx);
      if (!line) throw AppError.notFound("That item is no longer on the list");
      return work(line, tx);
    });
  }

  /** Changing the unit to one another pending line of the same item already uses joins the two lines. */
  async update(actor: Actor, listId: string, lineId: string, input: UpdateListItemInput): Promise<void> {
    await this.withLine(actor, listId, lineId, async (line, tx) => {
      const unit = (input.unit ?? line.unit) as Unit;
      const quantity = input.quantity ?? line.quantity;
      if (!line.purchasedAt && input.unit && input.unit !== line.unit) {
        const twin = (await this.lines.pending(listId, [line.itemId], tx)).find((l) => l.id !== line.id && compatible(l.unit, unit));
        if (twin) {
          await this.lines.softDelete(line.id, tx);
          await this.lines.updateLine(twin.id, { quantity: twin.quantity + convert(quantity, unit, twin.unit)! }, tx);
          return;
        }
      }
      await this.lines.updateLine(line.id, { ...input, quantity, unit }, tx);
    });
  }

  /** Ticking records what was bought. It never changes household stock: that waits until the shopping comes home. */
  async purchase(actor: Actor, listId: string, lineId: string, input: PurchaseInput): Promise<void> {
    await this.withLine(actor, listId, lineId, async (line, tx) => {
      if (input.purchased) {
        const totalPrice = input.totalPrice === undefined ? line.totalPrice : input.totalPrice;
        const purchasedQuantity = input.quantity ?? line.purchasedQuantity ?? line.quantity;
        await this.lines.updateLine(line.id, { purchasedAt: line.purchasedAt ?? new Date(), purchasedQuantity, purchasedUnit: input.unit ?? line.purchasedUnit ?? line.unit, totalPrice }, tx);
        return;
      }
      if (!line.purchasedAt) return;
      const twin = (await this.lines.pending(listId, [line.itemId], tx)).find((l) => l.unit === line.unit);
      if (twin) {
        await this.lines.softDelete(line.id, tx);
        await this.lines.updateLine(twin.id, { quantity: twin.quantity + line.quantity }, tx);
      } else await this.lines.updateLine(line.id, { purchasedAt: null, purchasedQuantity: null, purchasedUnit: null, totalPrice: null }, tx);
    });
  }

  async remove(actor: Actor, listId: string, lineId: string): Promise<void> {
    await this.withLine(actor, listId, lineId, (line, tx) => this.lines.softDelete(line.id, tx));
  }
}
