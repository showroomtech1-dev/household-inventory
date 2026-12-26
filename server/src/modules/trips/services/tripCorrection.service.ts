import type { Unit } from "../../../shared/domain/units";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import { CatalogueService } from "../../catalogue/services/catalogue.service";
import { MarketService } from "../../markets/services/market.service";
import { PriceService } from "../../prices/services/price.service";
import { diff } from "../domain/corrections";
import type { TripRecord } from "../dto/trip.dto";
import { TripCorrectionRepository, TripItemRepository, TripRepository } from "../repositories/trip.repository";
import type { AddTripItemInput, CorrectTripItemInput, UpdateTripInput } from "../validators/trip.schema";

const MAX_LINES = 200;

/** Fixes mistakes in a recorded trip. The original values stay on the line and every change is logged. */
export class TripCorrectionService {
  static Instance = new TripCorrectionService();
  private constructor(
    private readonly trips = TripRepository.Instance,
    private readonly items = TripItemRepository.Instance,
    private readonly corrections = TripCorrectionRepository.Instance,
    private readonly markets = MarketService.Instance,
    private readonly catalogue = CatalogueService.Instance,
    private readonly prices = PriceService.Instance,
  ) {}

  private async locked(actor: Actor, id: string, tx: Tx): Promise<TripRecord> {
    const trip = await this.trips.lock(id, actor.householdId, tx);
    if (!trip) throw AppError.notFound("Shopping trip not found");
    return trip;
  }

  async updateTrip(actor: Actor, id: string, input: UpdateTripInput): Promise<void> {
    await runInTransaction(async (tx) => {
      const trip = await this.locked(actor, id, tx);
      const moved = input.marketId && input.marketId !== trip.marketId ? await this.markets.require(actor, input.marketId, tx) : null;
      const next = { marketId: moved?.id, marketName: moved?.name, shoppedOn: input.shoppedOn, notes: input.notes };
      const change = diff<Pick<TripRecord, "marketId" | "marketName" | "shoppedOn" | "notes">>(trip, next);
      if (!change) return;
      await this.trips.updateTrip(id, change.after, tx);
      await this.corrections.append({ tripId: id, tripItemId: null, ...change, reason: input.reason ?? null, createdBy: actor.id }, tx);
      if (moved || change.after.shoppedOn) await this.prices.rerecord({ ...trip, ...change.after }, await this.items.allFor(id, tx), tx);
    });
  }

  /** Something bought but left out when the trip was saved. It waits to be confirmed as brought home, like the rest. */
  async addItem(actor: Actor, tripId: string, input: AddTripItemInput): Promise<{ id: string }> {
    return runInTransaction(async (tx) => {
      const trip = await this.locked(actor, tripId, tx);
      if ((await this.items.allFor(tripId, tx)).length >= MAX_LINES) throw AppError.unprocessable(`A trip can hold ${MAX_LINES} items at most`);
      const [item] = await this.catalogue.resolve(actor, [input], tx);
      const lines = await this.items.addLines(tripId, [{ itemId: item.id, itemName: item.name, description: input.description, quantity: input.quantity, unit: input.unit, totalPrice: input.totalPrice ?? null }], tx);
      await this.corrections.append({ tripId, tripItemId: lines[0].id, before: { voided: true }, after: { voided: false }, reason: "Added after the trip was saved", createdBy: actor.id }, tx);
      await this.prices.record(trip, lines, tx);
      return { id: lines[0].id };
    });
  }

  async correctItem(actor: Actor, tripId: string, itemId: string, input: CorrectTripItemInput): Promise<void> {
    await runInTransaction(async (tx) => {
      const trip = await this.locked(actor, tripId, tx);
      const [line] = await this.items.allFor(tripId, tx, [itemId]);
      if (!line) throw AppError.notFound("That item isn't part of this trip");
      const [item] = input.item ? await this.catalogue.resolve(actor, [{ ...input.item, unit: input.unit ?? line.unit }], tx) : [];
      const swapped = item && item.id !== line.itemId ? item : undefined;
      if (swapped && line.stockedAt) throw AppError.conflict(`${line.itemName} is already in your household stock, so it can't become another item`);
      const current = { itemId: line.itemId, itemName: line.itemName, description: line.description, quantity: line.quantity, unit: line.unit, totalPrice: line.totalPrice, voided: Boolean(line.voidedAt) };
      const change = diff(current, { itemId: swapped?.id, itemName: swapped?.name, description: input.description, quantity: input.quantity, unit: input.unit as Unit | undefined, totalPrice: input.totalPrice, voided: input.voided });
      if (!change) return;
      const { voided, ...values } = change.after;
      // The first amounts are shown beside the new ones only when an amount changed. A swapped item is in the log.
      const amounts = values.quantity !== undefined || values.unit !== undefined || values.totalPrice !== undefined;
      const update = { ...values, ...(voided === undefined ? {} : { voidedAt: voided ? new Date() : null }), ...(amounts ? { correctedAt: new Date() } : {}) };
      await this.items.updateLine(itemId, update, tx);
      await this.corrections.append({ tripId, tripItemId: itemId, ...change, reason: input.reason ?? null, createdBy: actor.id }, tx);
      if (amounts || swapped || voided !== undefined) await this.prices.rerecord(trip, [{ ...line, ...update }], tx);
    });
  }
}
