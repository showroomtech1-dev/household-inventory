import { listNames, plural } from "../../../shared/domain/text";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction } from "../../../shared/repositories/transaction";
import { MarketService } from "../../markets/services/market.service";
import { NotificationService } from "../../notifications/services/notification.service";
import type { ListDTO } from "../dto/list.dto";
import { ListRepository } from "../repositories/list.repository";
import { ListItemRepository } from "../repositories/listItem.repository";
import type { ListFieldsInput, ListListsQuery } from "../validators/list.schema";
import { ListItemService } from "./listItem.service";

export class ListService {
  static Instance = new ListService();
  private constructor(
    private readonly lists = ListRepository.Instance,
    private readonly lines = ListItemRepository.Instance,
    private readonly listItems = ListItemService.Instance,
    private readonly markets = MarketService.Instance,
    private readonly notifications = NotificationService.Instance,
  ) {}

  list(actor: Actor, query: ListListsQuery) {
    return this.lists.list(actor.householdId, query.status, query);
  }

  async detail(actor: Actor, id: string): Promise<ListDTO> {
    const list = await this.lists.summary(id, actor.householdId);
    if (!list) throw AppError.notFound("Shopping list not found");
    return { ...list, items: await this.lines.forList(id) };
  }

  async create(actor: Actor, input: ListFieldsInput): Promise<{ id: string; name: string }> {
    if (input.marketId) await this.markets.require(actor, input.marketId);
    const { id, name } = await this.lists.createList({ ...input, name: input.name ?? this.listItems.defaultName(actor), householdId: actor.householdId, createdBy: actor.id });
    return { id, name };
  }

  async update(actor: Actor, id: string, input: ListFieldsInput): Promise<void> {
    if (input.marketId) await this.markets.require(actor, input.marketId);
    await runInTransaction(async (tx) => {
      await this.listItems.lockActive(actor, id, tx);
      await this.lists.updateList(id, input, tx);
    });
  }

  /** Any trip recorded from the list stays in the shopping history. */
  async remove(actor: Actor, id: string): Promise<void> {
    if (!(await this.lists.findInHousehold(id, actor.householdId))) throw AppError.notFound("Shopping list not found");
    await this.lists.softDelete(id);
  }

  /** Job: one message per list when items pass the waiting limit; each item is only ever mentioned once. */
  async sweepStale(): Promise<{ notified: number }> {
    const groups = await this.lines.stale(200);
    for (const g of groups) {
      await runInTransaction(async (tx) => {
        await this.notifications.notify(
          {
            householdId: g.householdId,
            type: "list.stale_items",
            title: `${plural(g.names.length, "item")} waiting on your list`,
            body: `${listNames(g.names)} ${g.names.length === 1 ? "has" : "have"} been on "${g.listName}" for more than ${plural(g.days, "day")}.`,
            linkPath: `/lists/${g.listId}`,
            dedupeKey: `list.stale_items:${g.listId}:${[...g.itemIds].sort()[0]}`,
          },
          tx,
        );
        await this.lines.markStaleNotified(g.itemIds, tx);
      });
    }
    return { notified: groups.length };
  }
}
