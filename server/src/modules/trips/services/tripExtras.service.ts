import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import { diff } from "../domain/corrections";
import type { PhotoInput } from "../../../shared/utils/zod";
import type { TripItemRecord, TripServiceDTO } from "../dto/trip.dto";
import { TripCorrectionRepository, TripItemRepository, TripPhotoRepository, TripRepository, TripServiceRepository } from "../repositories/trip.repository";
import type { ServiceInput } from "../validators/trip.schema";

const MAX_SERVICES = 50;
/** How a service reads in the trip's log. */
interface Logged {
  service: string | null;
  description: string | null;
  servicePrice: number | null;
}
const NOTHING: Logged = { service: null, description: null, servicePrice: null };

/** What goes with a trip besides its items: their photos, and work paid for at the market. Neither changes stock or item prices. */
export class TripExtrasService {
  static Instance = new TripExtrasService();
  private constructor(
    private readonly trips = TripRepository.Instance,
    private readonly items = TripItemRepository.Instance,
    private readonly photos = TripPhotoRepository.Instance,
    private readonly services = TripServiceRepository.Instance,
    private readonly corrections = TripCorrectionRepository.Instance,
  ) {}

  private async lock(actor: Actor, tripId: string, tx: Tx): Promise<void> {
    if (!(await this.trips.lock(tripId, actor.householdId, tx))) throw AppError.notFound("Shopping trip not found");
  }

  async photo(actor: Actor, tripId: string, itemId: string): Promise<string> {
    const data = await this.photos.full(tripId, itemId, actor.householdId);
    if (!data) throw AppError.notFound("This item has no photo");
    return data.toString("base64");
  }

  async setPhoto(actor: Actor, tripId: string, itemId: string, photo: PhotoInput | null): Promise<void> {
    await runInTransaction(async (tx) => {
      await this.lock(actor, tripId, tx);
      if (!(await this.items.allFor(tripId, tx, [itemId])).length) throw AppError.notFound("That item isn't part of this trip");
      await this.photos.replace(itemId, photo, tx);
    });
  }

  async addService(actor: Actor, tripId: string, input: ServiceInput): Promise<{ id: string }> {
    return runInTransaction(async (tx) => {
      await this.lock(actor, tripId, tx);
      if ((await this.services.forTrip(tripId, tx)).length >= MAX_SERVICES) throw AppError.unprocessable(`A trip can hold ${MAX_SERVICES} of these at most`);
      const lines = await this.items.allFor(tripId, tx);
      this.assertOnTrip(input.tripItemIds, lines);
      const next = { name: input.name, description: input.description ?? null, totalPrice: input.totalPrice ?? null };
      const id = await this.services.add({ tripId, ...next, createdBy: actor.id }, input.tripItemIds, tx);
      await this.log(actor, tripId, NOTHING, this.describe({ ...next, tripItemIds: input.tripItemIds }, lines), tx);
      return { id };
    });
  }

  async updateService(actor: Actor, tripId: string, id: string, input: ServiceInput): Promise<void> {
    await runInTransaction(async (tx) => {
      const { old, lines } = await this.existing(actor, tripId, id, tx);
      this.assertOnTrip(input.tripItemIds, lines);
      // Left out means unchanged, as an older copy of the app doesn't know about it.
      const description = input.description === undefined ? old.description : input.description;
      const next = { name: input.name, description, totalPrice: input.totalPrice ?? null };
      await this.services.change(id, next, input.tripItemIds, tx);
      await this.log(actor, tripId, this.describe(old, lines), this.describe({ ...next, tripItemIds: input.tripItemIds }, lines), tx);
    });
  }

  async removeService(actor: Actor, tripId: string, id: string): Promise<void> {
    await runInTransaction(async (tx) => {
      const { old, lines } = await this.existing(actor, tripId, id, tx);
      await this.services.remove(id, tx);
      await this.log(actor, tripId, this.describe(old, lines), NOTHING, tx);
    });
  }

  private async existing(actor: Actor, tripId: string, id: string, tx: Tx): Promise<{ old: TripServiceDTO; lines: TripItemRecord[] }> {
    await this.lock(actor, tripId, tx);
    const old = (await this.services.forTrip(tripId, tx)).find((s) => s.id === id);
    if (!old) throw AppError.notFound("That isn't on this trip any more");
    return { old, lines: await this.items.allFor(tripId, tx) };
  }

  private assertOnTrip(ids: string[], lines: TripItemRecord[]): void {
    const known = new Set(lines.map((l) => l.id));
    if (!ids.every((id) => known.has(id))) throw AppError.notFound("One of those items isn't part of this trip");
  }

  private describe(s: Omit<TripServiceDTO, "id">, lines: TripItemRecord[]): Logged {
    const names = lines.filter((l) => s.tripItemIds.includes(l.id)).map((l) => l.itemName);
    return { service: `${s.name} (${names.join(", ")})`, description: s.description, servicePrice: s.totalPrice };
  }

  private async log(actor: Actor, tripId: string, before: Logged, after: Logged, tx: Tx): Promise<void> {
    const change = diff(before, after);
    if (change) await this.corrections.append({ tripId, tripItemId: null, ...change, reason: null, createdBy: actor.id }, tx);
  }
}
