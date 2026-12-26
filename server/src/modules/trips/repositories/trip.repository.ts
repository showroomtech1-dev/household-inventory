import { In } from "typeorm";
import type { PageParams, Paginated } from "../../../shared/pagination/paginate";
import { BaseRepository, likePattern } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { DayItemDTO, NewTripLine, TripCorrectionDTO, TripDTO, TripItemDTO, TripItemRecord, TripListDTO, TripRecord, TripServiceDTO } from "../dto/trip.dto";
import { ShoppingTrip } from "../entities/shoppingTrip.entity";
import { ShoppingTripItem } from "../entities/shoppingTripItem.entity";
import { TripCorrection } from "../entities/tripCorrection.entity";
import { TripItemPhoto } from "../entities/tripItemPhoto.entity";
import { TripItemReview } from "../entities/tripItemReview.entity";
import { TripServiceCharge, TripServiceItem } from "../entities/tripService.entity";

const TOTALS = `
  CROSS JOIN LATERAL (
    SELECT count(*)::int AS n, (COALESCE(sum(ti.total_price), 0) + (SELECT COALESCE(sum(s.total_price), 0) FROM shopping_trip_services s WHERE s.trip_id = t.id))::float8 AS total, (count(*) FILTER (WHERE ti.total_price IS NULL))::int AS unpriced,
           (count(*) FILTER (WHERE ti.stocked_at IS NULL))::int AS awaiting,
           (count(*) FILTER (WHERE EXISTS (SELECT 1 FROM shopping_trip_item_reviews r WHERE r.trip_item_id = ti.id)))::int AS reviewed, COALESCE(array_agg(ti.item_name ORDER BY ti.created_at, ti.id), '{}') AS names
      FROM shopping_trip_items ti WHERE ti.trip_id = t.id AND ti.voided_at IS NULL) x`;
const COLUMNS = `t.id, t.market_id AS "marketId", t.market_name AS "marketName", t.shopped_on AS "shoppedOn", t.notes, x.n AS "itemCount", x.total, x.unpriced AS "unpricedCount", x.awaiting AS "awaitingStock", x.reviewed AS "reviewedCount"`;
const LINE_COLUMNS = `ti.id, ti.item_id AS "itemId", ti.item_name AS name, ti.description, ti.quantity::float8 AS quantity, ti.unit, round(ti.total_price / ti.quantity, 2)::float8 AS "unitPrice", ti.total_price::float8 AS "totalPrice",
              CASE WHEN ti.corrected_at IS NOT NULL THEN json_build_object('quantity', ti.original_quantity, 'unit', ti.original_unit, 'totalPrice', ti.original_total_price) END AS original,
              ti.voided_at AS "voidedAt", ti.stocked_at AS "stockedAt", inv.unit AS "stockUnit",
              CASE WHEN p.id IS NOT NULL THEN json_build_object('id', p.id, 'thumbnail', replace(encode(p.thumbnail, 'base64'), chr(10), '')) END AS photo,
              CASE WHEN r.id IS NOT NULL THEN json_build_object('rating', r.rating, 'note', r.note) END AS review`;
const LINES = `shopping_trip_items ti JOIN shopping_trips t ON t.id = ti.trip_id LEFT JOIN shopping_trip_item_photos p ON p.trip_item_id = ti.id LEFT JOIN shopping_trip_item_reviews r ON r.trip_item_id = ti.id
         LEFT JOIN household_inventories inv ON inv.item_id = ti.item_id AND inv.household_id = t.household_id AND inv.deleted_at IS NULL`;

export class TripRepository extends BaseRepository<ShoppingTrip> {
  static Instance = new TripRepository();
  private constructor() {
    super(ShoppingTrip);
  }

  /** shopping_trips(household_id, shopped_on) */
  list(householdId: string, f: { marketId?: string; from?: string; to?: string; search?: string }, page: PageParams): Promise<Paginated<TripListDTO>> {
    const where = `t.household_id = $1 AND t.deleted_at IS NULL AND ($2::uuid IS NULL OR t.market_id = $2) AND ($3::date IS NULL OR t.shopped_on >= $3) AND ($4::date IS NULL OR t.shopped_on <= $4)
      AND ($5::text IS NULL OR t.market_name ILIKE $5 OR EXISTS (SELECT 1 FROM shopping_trip_items s WHERE s.trip_id = t.id AND s.item_name ILIKE $5))`;
    return this.page(
      `SELECT ${COLUMNS}, x.names[1:4] AS "itemNames" FROM shopping_trips t ${TOTALS} WHERE ${where} ORDER BY t.shopped_on DESC, t.created_at DESC, t.id`,
      `SELECT count(*)::int AS n FROM shopping_trips t WHERE ${where}`,
      [householdId, f.marketId ?? null, f.from ?? null, f.to ?? null, f.search ? likePattern(f.search) : null],
      page,
    );
  }

  async header(id: string, householdId: string): Promise<Omit<TripDTO, "items" | "services" | "corrections"> | null> {
    const [row] = await this.sql<Omit<TripDTO, "items" | "services" | "corrections">>(
      `SELECT ${COLUMNS}, t.currency, l.id AS "listId", l.name AS "listName" FROM shopping_trips t ${TOTALS} LEFT JOIN shopping_lists l ON l.id = t.shopping_list_id AND l.deleted_at IS NULL
        WHERE t.id = $1 AND t.household_id = $2 AND t.deleted_at IS NULL`,
      [id, householdId],
    );
    return row ?? null;
  }

  lock(id: string, householdId: string, tx: Tx): Promise<TripRecord | null> {
    return this.repo(tx).findOne({ where: { id, householdId }, lock: { mode: "pessimistic_write" } });
  }

  async createTrip(data: Omit<TripRecord, "id"> & { shoppingListId: string | null; createdBy: string }, tx: Tx): Promise<TripRecord> {
    return this.create(data, tx);
  }

  updateTrip(id: string, data: Partial<Pick<TripRecord, "marketId" | "marketName" | "shoppedOn" | "notes">>, tx: Tx): Promise<void> {
    return this.update(id, data, tx);
  }
}

export class TripItemRepository extends BaseRepository<ShoppingTripItem> {
  static Instance = new TripItemRepository();
  private constructor() {
    super(ShoppingTripItem);
  }

  forTrip(tripId: string): Promise<TripItemDTO[]> {
    return this.sql(`SELECT ${LINE_COLUMNS} FROM ${LINES} WHERE ti.trip_id = $1 ORDER BY ti.created_at, ti.id LIMIT 300`, [tripId]);
  }

  /** What was bought on one day, each with the last live price paid on an earlier day in the same base unit. IDX_price_history_item. */
  forDay(householdId: string, date: string): Promise<DayItemDTO[]> {
    return this.sql(
      `SELECT ${LINE_COLUMNS}, t.id AS "tripId", t.market_name AS "marketName",
              CASE WHEN last.id IS NOT NULL THEN json_build_object('baseUnit', paid.base_unit, 'now', paid.base_unit_price, 'previous', last.base_unit_price, 'previousMarket', last.market_name, 'previousOn', last.purchased_on) END AS price
         FROM ${LINES} LEFT JOIN price_history paid ON paid.trip_item_id = ti.id AND paid.superseded_at IS NULL
         LEFT JOIN LATERAL (
           SELECT h.id, h.base_unit_price, h.purchased_on, m.name AS market_name FROM price_history h JOIN markets m ON m.id = h.market_id
            WHERE h.household_id = $1 AND h.item_id = ti.item_id AND h.base_unit = paid.base_unit AND h.superseded_at IS NULL AND h.purchased_on < $2
            ORDER BY h.purchased_on DESC, h.recorded_at DESC, h.id LIMIT 1) last ON true
        WHERE t.household_id = $1 AND t.shopped_on = $2 AND t.deleted_at IS NULL AND ti.voided_at IS NULL ORDER BY t.created_at, ti.created_at, ti.id LIMIT 500`,
      [householdId, date],
    );
  }

  addLines(tripId: string, lines: NewTripLine[], tx: Tx): Promise<TripItemRecord[]> {
    return this.createMany(
      lines.map((l) => ({ ...l, tripId, originalQuantity: l.quantity, originalUnit: l.unit, originalTotalPrice: l.totalPrice })),
      tx,
    ) as unknown as Promise<TripItemRecord[]>;
  }

  /** Every line of a trip whose row is already locked. */
  allFor(tripId: string, tx: Tx, ids?: string[]): Promise<TripItemRecord[]> {
    return this.repo(tx).find({ where: { tripId, ...(ids ? { id: In(ids) } : {}) }, take: 300 }) as unknown as Promise<TripItemRecord[]>;
  }

  updateLine(id: string, data: Partial<Pick<TripItemRecord, "itemId" | "itemName" | "description" | "quantity" | "unit" | "totalPrice" | "voidedAt" | "stockedAt">> & { correctedAt?: Date }, tx: Tx): Promise<void> {
    return this.update(id, data, tx);
  }
}

export class TripPhotoRepository extends BaseRepository<TripItemPhoto> {
  static Instance = new TripPhotoRepository();
  private constructor() {
    super(TripItemPhoto);
  }

  /** A new row each time, so its id tells the app that the picture changed. */
  async replace(tripItemId: string, photo: { data: Buffer; thumbnail: Buffer } | null, tx: Tx): Promise<void> {
    await this.repo(tx).delete({ tripItemId });
    if (photo) await this.create({ tripItemId, ...photo }, tx);
  }

  async full(tripId: string, tripItemId: string, householdId: string): Promise<Buffer | null> {
    const [row] = await this.sql<{ data: Buffer }>(
      `SELECT p.data FROM shopping_trip_item_photos p JOIN shopping_trip_items ti ON ti.id = p.trip_item_id JOIN shopping_trips t ON t.id = ti.trip_id
        WHERE ti.id = $2 AND t.id = $1 AND t.household_id = $3 AND t.deleted_at IS NULL`,
      [tripId, tripItemId, householdId],
    );
    return row?.data ?? null;
  }
}

export class TripReviewRepository extends BaseRepository<TripItemReview> {
  static Instance = new TripReviewRepository();
  private constructor() {
    super(TripItemReview);
  }

  async replace(tripItemId: string, review: { rating: string; note: string | null; createdBy: string } | null, tx: Tx): Promise<void> {
    await this.repo(tx).delete({ tripItemId });
    if (review) await this.create({ tripItemId, ...review }, tx);
  }
}

export class TripServiceRepository extends BaseRepository<TripServiceCharge> {
  static Instance = new TripServiceRepository();
  private constructor() {
    super(TripServiceCharge);
  }

  forTrip(tripId: string, tx?: Tx): Promise<TripServiceDTO[]> {
    return this.sql(
      `SELECT s.id, s.name, s.description, s.total_price::float8 AS "totalPrice", COALESCE((SELECT json_agg(si.trip_item_id) FROM shopping_trip_service_items si WHERE si.service_id = s.id), '[]') AS "tripItemIds"
         FROM shopping_trip_services s WHERE s.trip_id = $1 ORDER BY s.created_at, s.id LIMIT 100`,
      [tripId],
      tx,
    );
  }

  async add(data: { tripId: string; name: string; description: string | null; totalPrice: number | null; createdBy: string }, tripItemIds: string[], tx: Tx): Promise<string> {
    const { id } = await this.create(data, tx);
    await this.setItems(id, tripItemIds, tx);
    return id;
  }

  async change(id: string, data: { name: string; description: string | null; totalPrice: number | null }, tripItemIds: string[], tx: Tx): Promise<void> {
    await this.update(id, data, tx);
    await tx.getRepository(TripServiceItem).delete({ serviceId: id });
    await this.setItems(id, tripItemIds, tx);
  }

  private async setItems(serviceId: string, tripItemIds: string[], tx: Tx): Promise<void> {
    await tx.getRepository(TripServiceItem).insert(tripItemIds.map((tripItemId) => ({ serviceId, tripItemId })));
  }

  async remove(id: string, tx: Tx): Promise<void> {
    await this.repo(tx).delete(id);
  }
}

export class TripCorrectionRepository extends BaseRepository<TripCorrection> {
  static Instance = new TripCorrectionRepository();
  private constructor() {
    super(TripCorrection);
  }
  async append(data: { tripId: string; tripItemId: string | null; before: object; after: object; reason: string | null; createdBy: string }, tx: Tx): Promise<void> {
    await this.create(data as Partial<TripCorrection>, tx);
  }
  forTrip(tripId: string): Promise<TripCorrectionDTO[]> {
    return this.sql(
      `SELECT c.id, ti.item_name AS "itemName", c.before, c.after, c.reason, c.created_at AS "createdAt" FROM shopping_trip_corrections c LEFT JOIN shopping_trip_items ti ON ti.id = c.trip_item_id
        WHERE c.trip_id = $1 ORDER BY c.created_at DESC, c.id LIMIT 100`,
      [tripId],
    );
  }
}
