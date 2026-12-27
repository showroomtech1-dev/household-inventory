import { can } from "../../../config/permissions";
import type { Actor } from "../../../shared/http/actor";
import { todayIn } from "../../../shared/utils/dates";
import { FoodService } from "../../food/services/food.service";
import { ReportRepository } from "../../insights/repositories/report.repository";
import { InventoryService } from "../../inventory/services/inventory.service";
import { ListService } from "../../lists/services/list.service";
import { ReminderService } from "../../notifications/services/reminder.service";
import { PriceService } from "../../prices/services/price.service";
import { TripService } from "../../trips/services/trip.service";

const monthStart = (day: string, back = 0) => {
  const [y, m] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 - back, 1)).toISOString().slice(0, 10);
};

export class DashboardService {
  static Instance = new DashboardService();
  private constructor(
    private readonly inventory = InventoryService.Instance,
    private readonly lists = ListService.Instance,
    private readonly trips = TripService.Instance,
    private readonly prices = PriceService.Instance,
    private readonly reminders = ReminderService.Instance,
    private readonly food = FoodService.Instance,
    private readonly reports = ReportRepository.Instance,
  ) {}

  /** What the household spends, and nothing at all for someone who may not see it. */
  private async spending(actor: Actor, today: string) {
    if (!can(actor, "report.read")) return null;
    // Six months, so the dashboard can show this month in context.
    const [trips, monthly, priceChanges] = await Promise.all([
      this.trips.list(actor, { page: 1, limit: 1 }),
      this.reports.monthly({ householdId: actor.householdId, from: monthStart(today, 5), to: today }),
      this.prices.changes(actor, { since: monthStart(today, 3), increasesOnly: false, limit: 5 }),
    ]);
    return { lastTrip: trips.data[0] ?? null, thisMonth: monthly.at(-1)?.spent ?? 0, lastMonth: monthly.at(-2)?.spent ?? 0, monthly, priceChanges };
  }

  async overview(actor: Actor) {
    const today = todayIn(actor.timeZone);
    const [stock, lists, spending, reminders, food] = await Promise.all([
      this.inventory.summary(actor),
      this.lists.list(actor, { status: "active", page: 1, limit: 20 }),
      this.spending(actor, today),
      this.reminders.list(actor, { status: "pending", page: 1, limit: 3 }),
      this.food.list(actor, { view: "left", page: 1, limit: 4 }),
    ]);
    return {
      stock,
      pendingListItems: lists.data.reduce((n, l) => n + l.itemCount - l.purchasedCount, 0),
      currentList: lists.data[0] ?? null,
      spending,
      reminders: reminders.data,
      cookedFood: food.data,
    };
  }
}
