import { baseUnit, toBase, type Unit } from "../../../shared/domain/units";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import type { Tx } from "../../../shared/repositories/transaction";
import { groupPrices, priceChange } from "../domain/priceStats";
import type { ItemPricesDTO, PriceSummaryDTO } from "../dto/price.dto";
import { PriceRepository } from "../repositories/price.repository";
import type { ListPricesQuery } from "../validators/price.schema";

interface PricedLine {
  id: string;
  itemId: string;
  quantity: number;
  unit: string;
  totalPrice: number | null;
  voidedAt?: Date | null;
}

export class PriceService {
  static Instance = new PriceService();
  private constructor(private readonly prices = PriceRepository.Instance) {}

  /** Records what was really paid. A line without a price adds nothing: we never guess one. */
  async record(trip: { householdId: string; marketId: string; shoppedOn: string }, lines: PricedLine[], tx: Tx, recordedAt?: Map<string, Date>): Promise<void> {
    const rows = lines
      .filter((l) => l.totalPrice !== null && !l.voidedAt)
      .map((l) => {
        const unit = l.unit as Unit;
        return {
          householdId: trip.householdId,
          marketId: trip.marketId,
          purchasedOn: trip.shoppedOn,
          itemId: l.itemId,
          tripItemId: l.id,
          quantity: l.quantity,
          unit,
          totalPrice: l.totalPrice!,
          baseUnit: baseUnit(unit),
          baseUnitPrice: Math.round((l.totalPrice! / toBase(l.quantity, unit)) * 10_000) / 10_000,
          recordedAt: recordedAt?.get(l.id) ?? new Date(),
        };
      });
    await this.prices.append(rows, tx);
  }

  /** After a correction: old prices are kept as superseded and the corrected ones take their place in time. */
  async rerecord(trip: { householdId: string; marketId: string; shoppedOn: string }, lines: PricedLine[], tx: Tx): Promise<void> {
    if (!lines.length) return;
    const recordedAt = await this.prices.supersede(
      lines.map((l) => l.id),
      tx,
    );
    await this.record(trip, lines, tx, recordedAt);
  }

  async list(actor: Actor, query: ListPricesQuery) {
    const { data, meta } = await this.prices.list(actor.householdId, query, query);
    return { data: data.map((r) => ({ ...r, change: priceChange(r.previous, r.latest) })), meta };
  }

  async changes(actor: Actor, options: { since: string; increasesOnly: boolean; limit: number }): Promise<PriceSummaryDTO[]> {
    return (await this.prices.changes(actor.householdId, options)).map((r) => ({ ...r, change: priceChange(r.previous, r.latest) }));
  }

  async forItem(actor: Actor, itemId: string): Promise<ItemPricesDTO> {
    const [item, points] = await Promise.all([this.prices.itemHeader(actor.householdId, itemId), this.prices.points(actor.householdId, itemId)]);
    if (!item) throw AppError.notFound("Item not found");
    return { itemId, ...item, groups: groupPrices(points) };
  }
}
