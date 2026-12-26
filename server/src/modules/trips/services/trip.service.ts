import type { Unit } from "../../../shared/domain/units";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import { HouseholdRepository } from "../../accounts/repositories/household.repository";
import { CatalogueService } from "../../catalogue/services/catalogue.service";
import { InventoryService } from "../../inventory/services/inventory.service";
import { ListRepository } from "../../lists/repositories/list.repository";
import { ListItemRepository } from "../../lists/repositories/listItem.repository";
import { ListItemService } from "../../lists/services/listItem.service";
import { MarketService } from "../../markets/services/market.service";
import { PriceService } from "../../prices/services/price.service";
import type { NewTripLine, TripDTO, TripRecord } from "../dto/trip.dto";
import { TripCorrectionRepository, TripItemRepository, TripRepository, TripServiceRepository } from "../repositories/trip.repository";
import type { CompleteListInput, CreateTripInput, ListTripsQuery, StockTripInput } from "../validators/trip.schema";

export class TripService {
  static Instance = new TripService();
  private constructor(
    private readonly trips = TripRepository.Instance,
    private readonly items = TripItemRepository.Instance,
    private readonly corrections = TripCorrectionRepository.Instance,
    private readonly services = TripServiceRepository.Instance,
    private readonly households = HouseholdRepository.Instance,
    private readonly markets = MarketService.Instance,
    private readonly catalogue = CatalogueService.Instance,
    private readonly inventory = InventoryService.Instance,
    private readonly prices = PriceService.Instance,
    private readonly lists = ListRepository.Instance,
    private readonly listLines = ListItemRepository.Instance,
    private readonly listItems = ListItemService.Instance,
  ) {}

  list(actor: Actor, query: ListTripsQuery) {
    return this.trips.list(actor.householdId, query, query);
  }

  async detail(actor: Actor, id: string): Promise<TripDTO> {
    const trip = await this.trips.header(id, actor.householdId);
    if (!trip) throw AppError.notFound("Shopping trip not found");
    const [items, services, corrections] = await Promise.all([this.items.forTrip(id), this.services.forTrip(id), this.corrections.forTrip(id)]);
    return { ...trip, items, services, corrections };
  }

  /** Saves the trip and its prices together. Household stock is not touched here. */
  private async save(actor: Actor, input: { marketId: string; shoppedOn: string; notes?: string | null; listId: string | null }, lines: NewTripLine[], tx: Tx): Promise<TripRecord & { itemIds: string[] }> {
    const market = await this.markets.require(actor, input.marketId, tx);
    const currency = await this.households.currency(actor.householdId, tx);
    const trip = await this.trips.createTrip(
      { householdId: actor.householdId, marketId: market.id, marketName: market.name, shoppedOn: input.shoppedOn, currency, notes: input.notes ?? null, shoppingListId: input.listId, createdBy: actor.id },
      tx,
    );
    const saved = await this.items.addLines(trip.id, lines, tx);
    await this.prices.record(trip, saved, tx);
    return { ...trip, itemIds: saved.map((l) => l.id) };
  }

  /** `itemIds` lines up with the items sent, so the app can send their photos next. */
  async create(actor: Actor, input: CreateTripInput): Promise<{ id: string; itemIds: string[] }> {
    return runInTransaction(async (tx) => {
      const resolved = await this.catalogue.resolve(actor, input.items, tx);
      const lines = input.items.map((l, i) => ({ itemId: resolved[i].id, itemName: resolved[i].name, description: l.description, quantity: l.quantity, unit: l.unit, totalPrice: l.totalPrice ?? null }));
      const { id, itemIds } = await this.save(actor, { ...input, listId: null }, lines, tx);
      return { id, itemIds };
    });
  }

  /** Turns a shopped list into a trip. What wasn't bought moves to a new list unless the person says otherwise. */
  async completeList(actor: Actor, listId: string, input: CompleteListInput): Promise<{ tripId: string; nextListId: string | null; carriedOver: number }> {
    return runInTransaction(async (tx) => {
      const list = await this.listItems.lockActive(actor, listId, tx);
      const lines = await this.listLines.purchased(listId, tx);
      if (!lines.length) throw AppError.unprocessable("Tick at least one item as purchased first");
      const trip = await this.save(actor, { ...input, listId }, lines, tx);

      let nextListId: string | null = null;
      let carriedOver = 0;
      if (input.carryOver && (await this.listLines.countPending(listId, tx)) > 0) {
        const name = list.name.replace(/ \(still to buy\)$/, "").slice(0, 100);
        nextListId = (await this.lists.createList({ householdId: actor.householdId, name: `${name} (still to buy)`, createdBy: actor.id }, tx)).id;
        carriedOver = await this.listLines.movePending(listId, nextListId, tx);
      }
      await this.lists.updateList(listId, { status: "completed", completedAt: new Date(), marketId: input.marketId }, tx);
      return { tripId: trip.id, nextListId, carriedOver };
    });
  }

  /** The person confirms what came home; only then does stock go up. Each line can be confirmed once. */
  async stock(actor: Actor, tripId: string, input: StockTripInput): Promise<{ stocked: number }> {
    return runInTransaction(async (tx) => {
      if (!(await this.trips.lock(tripId, actor.householdId, tx))) throw AppError.notFound("Shopping trip not found");
      const lines = new Map(
        (
          await this.items.allFor(
            tripId,
            tx,
            input.items.map((i) => i.tripItemId),
          )
        ).map((l) => [l.id, l]),
      );
      if (lines.size !== input.items.length) throw AppError.notFound("One of those items isn't part of this trip");
      for (const { tripItemId, quantity, unit } of input.items) {
        const line = lines.get(tripItemId)!;
        if (line.voidedAt) throw AppError.conflict(`${line.itemName} was removed from this trip`);
        if (line.stockedAt) throw AppError.conflict(`${line.itemName} is already in your household stock`);
        await this.inventory.receive(actor, { itemId: line.itemId, itemName: line.itemName, quantity, unit: unit as Unit, tripItemId }, tx);
        await this.items.updateLine(tripItemId, { stockedAt: new Date() }, tx);
      }
      return { stocked: input.items.length };
    });
  }
}
