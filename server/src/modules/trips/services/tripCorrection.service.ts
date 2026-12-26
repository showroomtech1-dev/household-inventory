import type { Unit } from "../../../shared/domain/units";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import { MarketService } from "../../markets/services/market.service";
import { PriceService } from "../../prices/services/price.service";
import { diff } from "../domain/corrections";
import type { TripRecord } from "../dto/trip.dto";
import { TripCorrectionRepository, TripItemRepository, TripRepository } from "../repositories/trip.repository";
import type { CorrectTripItemInput, UpdateTripInput } from "../validators/trip.schema";

/** Fixes mistakes in a recorded trip. The original values stay on the line and every change is logged. */
export class TripCorrectionService {
  static Instance = new TripCorrectionService();
  private constructor(
    private readonly trips = TripRepository.Instance,
    private readonly items = TripItemRepository.Instance,
    private readonly corrections = TripCorrectionRepository.Instance,
    private readonly markets = MarketService.Instance,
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

  async correctItem(actor: Actor, tripId: string, itemId: string, input: CorrectTripItemInput): Promise<void> {
    await runInTransaction(async (tx) => {
      const trip = await this.locked(actor, tripId, tx);
      const [line] = await this.items.allFor(tripId, tx, [itemId]);
      if (!line) throw AppError.notFound("That item isn't part of this trip");
      const current = { quantity: line.quantity, unit: line.unit, totalPrice: line.totalPrice, voided: Boolean(line.voidedAt) };
      const change = diff(current, { quantity: input.quantity, unit: input.unit as Unit | undefined, totalPrice: input.totalPrice, voided: input.voided });
      if (!change) return;
      const { voided, ...values } = change.after;
      const update = { ...values, ...(voided === undefined ? {} : { voidedAt: voided ? new Date() : null }), ...(Object.keys(values).length ? { correctedAt: new Date() } : {}) };
      await this.items.updateLine(itemId, update, tx);
      await this.corrections.append({ tripId, tripItemId: itemId, ...change, reason: input.reason ?? null, createdBy: actor.id }, tx);
      await this.prices.rerecord(trip, [{ ...line, ...update }], tx);
    });
  }
}
