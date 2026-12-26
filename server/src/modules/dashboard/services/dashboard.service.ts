import type { Actor } from "../../../shared/http/actor";
import { todayIn } from "../../../shared/utils/dates";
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
    private readonly reports = ReportRepository.Instance,
  ) {}

  async overview(actor: Actor) {
    const today = todayIn(actor.timeZone);
    // Six months, so the dashboard can show this month in context.
    const [stock, lists, trips, monthly] = await Promise.all([
      this.inventory.summary(actor),
      this.lists.list(actor, { status: "active", page: 1, limit: 20 }),
      this.trips.list(actor, { page: 1, limit: 1 }),
      this.reports.monthly({ householdId: actor.householdId, from: monthStart(today, 5), to: today }),
    ]);
    const [priceChanges, reminders] = await Promise.all([this.prices.changes(actor, { since: monthStart(today, 3), increasesOnly: false, limit: 5 }), this.reminders.list(actor, { status: "pending", page: 1, limit: 3 })]);
    return {
      stock,
      pendingListItems: lists.data.reduce((n, l) => n + l.itemCount - l.purchasedCount, 0),
      currentList: lists.data[0] ?? null,
      lastTrip: trips.data[0] ?? null,
      spentThisMonth: monthly.at(-1)?.spent ?? 0,
      spentLastMonth: monthly.at(-2)?.spent ?? 0,
      monthly,
      priceChanges,
      reminders: reminders.data,
    };
  }
}
