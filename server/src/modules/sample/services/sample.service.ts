import { randomUUID } from "node:crypto";
import { DEFAULT_CURRENCY } from "../../../config/constants";
import { normaliseName } from "../../../shared/domain/text";
import { baseUnit, toBase } from "../../../shared/domain/units";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import { todayIn } from "../../../shared/utils/dates";
import type { MeDTO } from "../../accounts/dto/account.dto";
import { HouseholdRepository } from "../../accounts/repositories/household.repository";
import { UserRepository } from "../../accounts/repositories/user.repository";
import { AccountService } from "../../accounts/services/account.service";
import { SessionService } from "../../accounts/services/session.service";
import { CatalogueService } from "../../catalogue/services/catalogue.service";
import { stockStatus } from "../../inventory/domain/stockRules";
import { MEAL_TEMPLATES } from "../../meals/domain/templates";
import { MealService } from "../../meals/services/meal.service";
import { SAMPLE_LIST, SAMPLE_MARKETS, SAMPLE_STOCK, SAMPLE_TRIPS } from "../domain/sampleData";
import { SampleRepository, type SampleRows } from "../repositories/sample.repository";

const DAY = 86_400_000;

/** A person can look around a sample household and step back out. Their own household is never written to. */
export class SampleService {
  static Instance = new SampleService();
  private constructor(
    private readonly users = UserRepository.Instance,
    private readonly households = HouseholdRepository.Instance,
    private readonly account = AccountService.Instance,
    private readonly sessions = SessionService.Instance,
    private readonly catalogue = CatalogueService.Instance,
    private readonly meals = MealService.Instance,
    private readonly sample = SampleRepository.Instance,
  ) {}

  async enter(actor: Actor): Promise<MeDTO> {
    const { householdId, created } = await runInTransaction(async (tx) => {
      const existing = await this.users.lockSample(actor.id, tx);
      const id = existing ?? (await this.build(actor, tx));
      await this.users.updateUser(actor.id, { sampleHouseholdId: id, viewingSample: true }, tx);
      return { householdId: id, created: !existing };
    });
    this.sessions.invalidateUser(actor.id);
    if (created)
      await this.meals.addTemplates(
        { ...actor, householdId },
        MEAL_TEMPLATES.slice(0, 5).map((t) => t.key),
      );
    return this.account.me(actor, householdId);
  }

  async exit(actor: Actor): Promise<MeDTO> {
    await this.users.updateUser(actor.id, { viewingSample: false });
    this.sessions.invalidateUser(actor.id);
    return this.account.me(actor, actor.homeHouseholdId);
  }

  async remove(actor: Actor): Promise<MeDTO> {
    await runInTransaction(async (tx) => {
      const id = await this.users.lockSample(actor.id, tx);
      await this.users.updateUser(actor.id, { viewingSample: false, sampleHouseholdId: null }, tx);
      if (id) await this.households.purgeSample(id, tx);
    });
    this.sessions.invalidateUser(actor.id);
    return this.account.me(actor, actor.homeHouseholdId);
  }

  private async build(actor: Actor, tx: Tx): Promise<string> {
    const household = await this.households.createHousehold({ name: "Sample household", currency: DEFAULT_CURRENCY, isSample: true }, tx);
    const owner = { householdId: household.id, createdBy: actor.id };

    const wanted = [...SAMPLE_TRIPS.flatMap((t) => t.lines.map(([name, , unit]) => ({ name, unit }))), ...SAMPLE_STOCK, ...SAMPLE_LIST.items];
    const items = await this.catalogue.resolve(
      { id: actor.id, householdId: household.id },
      wanted.map((w) => ({ name: w.name, unit: w.unit })),
      tx,
    );
    const itemId = new Map(wanted.map((w, i) => [w.name, items[i].id]));

    const now = Date.now();
    const today = Date.parse(todayIn(actor.timeZone));
    const ago = (days: number) => new Date(now - days * DAY);
    const markets = SAMPLE_MARKETS.map((m) => ({ ...m, ...owner, id: randomUUID(), normalizedName: normaliseName(m.name) }));
    const marketId = new Map(markets.map((m) => [m.name, m.id]));
    const rows: SampleRows = { markets, trips: [], tripItems: [], prices: [], stock: [], stockHistory: [], list: {}, listItems: [] };

    for (const t of SAMPLE_TRIPS) {
      const trip = {
        ...owner,
        id: randomUUID(),
        marketId: marketId.get(t.market)!,
        marketName: t.market,
        shoppedOn: new Date(today - t.daysAgo * DAY).toISOString().slice(0, 10),
        currency: DEFAULT_CURRENCY,
        notes: t.notes,
        createdAt: ago(t.daysAgo),
      };
      rows.trips.push(trip);
      for (const [name, quantity, unit, totalPrice] of t.lines) {
        const line = {
          id: randomUUID(),
          tripId: trip.id,
          itemId: itemId.get(name)!,
          itemName: name,
          quantity,
          unit,
          totalPrice,
          originalQuantity: quantity,
          originalUnit: unit,
          originalTotalPrice: totalPrice,
          stockedAt: ago(t.daysAgo),
          createdAt: ago(t.daysAgo),
        };
        rows.tripItems.push(line);
        rows.prices.push({
          householdId: household.id,
          itemId: line.itemId,
          marketId: trip.marketId,
          tripItemId: line.id,
          purchasedOn: trip.shoppedOn,
          quantity,
          unit,
          totalPrice,
          baseUnit: baseUnit(unit),
          baseUnitPrice: totalPrice / toBase(quantity, unit),
          recordedAt: line.createdAt,
        });
      }
    }
    for (const s of SAMPLE_STOCK) {
      const id = randomUUID();
      const status = stockStatus(s.quantity, s.minimum, false);
      const at = ago(s.daysAgo);
      rows.stock.push({ ...owner, id, itemId: itemId.get(s.name)!, quantity: s.quantity, unit: s.unit, minQuantity: s.minimum, status, statusSince: at, lastRestockedAt: ago(s.daysAgo + 10), createdAt: ago(s.daysAgo + 10) });
      const before = s.quantity + 2;
      const entry = { ...owner, inventoryId: id, unit: s.unit };
      rows.stockHistory.push({ ...entry, kind: "initial", quantityChange: before, quantityAfter: before, statusAfter: "in_stock", createdAt: ago(s.daysAgo + 10) });
      rows.stockHistory.push({ ...entry, kind: s.quantity === 0 ? "finish" : "use", quantityChange: -2, quantityAfter: s.quantity, statusAfter: status, createdAt: at });
    }
    rows.list = { ...owner, id: randomUUID(), name: SAMPLE_LIST.name, marketId: marketId.get("Mile 3 Market")!, createdAt: ago(2) };
    rows.listItems = SAMPLE_LIST.items.map((i) => ({ listId: rows.list.id, itemId: itemId.get(i.name)!, quantity: i.quantity, unit: i.unit, priority: i.priority, createdAt: ago(2) }));
    await this.sample.insertAll(rows, tx);
    return household.id;
  }
}
