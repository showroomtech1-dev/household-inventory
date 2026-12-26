import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction } from "../../../shared/repositories/transaction";
import { priceChange } from "../../prices/domain/priceStats";
import { againstLastTime } from "../domain/dayReview";
import type { DayReviewDTO } from "../dto/trip.dto";
import { TripItemRepository, TripRepository, TripReviewRepository } from "../repositories/trip.repository";
import type { ReviewItemInput } from "../validators/trip.schema";

/** More trips than anyone makes in a day. */
const MAX_TRIPS = 50;

/** Looking back over a day's shopping, and saying how each item turned out. */
export class TripReviewService {
  static Instance = new TripReviewService();
  private constructor(
    private readonly trips = TripRepository.Instance,
    private readonly items = TripItemRepository.Instance,
    private readonly reviews = TripReviewRepository.Instance,
  ) {}

  /** Every trip made that day, read as one. */
  async day(actor: Actor, date: string): Promise<DayReviewDTO> {
    const [{ data: trips }, rows] = await Promise.all([this.trips.list(actor.householdId, { from: date, to: date }, { page: 1, limit: MAX_TRIPS }), this.items.forDay(actor.householdId, date)]);
    const items = rows.map((r) => ({ ...r, price: r.price && { ...r.price, change: priceChange(r.price.previous, r.price.now)! } }));
    return { date, total: trips.reduce((sum, t) => sum + t.total, 0), trips, items, againstLastTime: againstLastTime(items) };
  }

  /** Null takes the review off. */
  async review(actor: Actor, tripId: string, itemId: string, input: ReviewItemInput | null): Promise<void> {
    await runInTransaction(async (tx) => {
      if (!(await this.trips.lock(tripId, actor.householdId, tx))) throw AppError.notFound("Shopping trip not found");
      const [line] = await this.items.allFor(tripId, tx, [itemId]);
      if (!line) throw AppError.notFound("That item isn't part of this trip");
      if (input && line.voidedAt) throw AppError.conflict(`${line.itemName} was removed from this trip`);
      await this.reviews.replace(itemId, input && { rating: input.rating, note: input.note ?? null, createdBy: actor.id }, tx);
    });
  }
}
