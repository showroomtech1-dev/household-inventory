import { normaliseName } from "../../../shared/domain/text";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import type { Tx } from "../../../shared/repositories/transaction";
import { MarketRepository } from "../repositories/market.repository";
import type { ListMarketsQuery, MarketInput } from "../validators/market.schema";

export class MarketService {
  static Instance = new MarketService();
  private constructor(private readonly markets = MarketRepository.Instance) {}

  list(actor: Actor, query: ListMarketsQuery) {
    return this.markets.list(actor.householdId, query.search, query);
  }

  async require(actor: Actor, id: string, tx?: Tx): Promise<{ id: string; name: string }> {
    const market = await this.markets.findInHousehold(id, actor.householdId, tx);
    if (!market) throw AppError.notFound("Market not found");
    return market;
  }

  private async assertNameFree(actor: Actor, name: string, exceptId?: string): Promise<string> {
    const key = normaliseName(name);
    const clash = await this.markets.findByKey(key, actor.householdId);
    if (clash && clash.id !== exceptId) throw AppError.conflict(`You already have "${clash.name}"`, [{ field: "name", message: `You already have "${clash.name}"` }]);
    return key;
  }

  async create(actor: Actor, input: MarketInput) {
    const normalizedName = await this.assertNameFree(actor, input.name);
    const { id, name } = await this.markets.createMarket({ ...input, normalizedName, householdId: actor.householdId, createdBy: actor.id });
    return { id, name };
  }

  /** Past trips keep the name they were recorded with. */
  async update(actor: Actor, id: string, input: Partial<MarketInput>): Promise<void> {
    await this.require(actor, id);
    const normalizedName = input.name ? await this.assertNameFree(actor, input.name, id) : undefined;
    await this.markets.updateMarket(id, { ...input, normalizedName });
  }

  /** Hidden from choices; trips and prices recorded there are untouched. */
  async remove(actor: Actor, id: string): Promise<void> {
    await this.require(actor, id);
    await this.markets.softDelete(id);
  }
}
