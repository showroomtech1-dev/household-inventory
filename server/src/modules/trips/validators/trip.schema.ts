import { z } from "zod";
import { paginationQuery } from "../../../shared/pagination/paginate";
import { RATINGS } from "../../catalogue/dto/catalogue.dto";
import { hasItemRef, idParams, isoDate, ITEM_REF_ERROR, itemRef, money, note, quantity, trimmed, unit, uuid } from "../../../shared/utils/zod";

/** Dates are compared a day ahead of UTC so nobody east of Greenwich is told that today is in the future. */
const shoppedOn = isoDate.refine((d) => Date.parse(d) <= Date.now() + 14 * 3_600_000, "The date can't be in the future");
const description = note(300);
const line = z.object({ ...itemRef, description, quantity, unit, totalPrice: money.nullish() }).refine(hasItemRef, ITEM_REF_ERROR);
const reason = note(300);

export const listTripsSchema = z.object({
  query: z.object({ ...paginationQuery, marketId: uuid.optional(), from: isoDate.optional(), to: isoDate.optional(), search: z.string().trim().max(100).optional() }),
});
export const tripIdSchema = z.object({ params: idParams("id") });
export const createTripSchema = z.object({ body: z.object({ marketId: uuid, shoppedOn, notes: note(1000), items: z.array(line).min(1, "Add at least one item").max(200) }) });
export const completeListSchema = z.object({ params: idParams("id"), body: z.object({ marketId: uuid, shoppedOn, notes: note(1000), carryOver: z.boolean().default(true) }) });
export const stockTripSchema = z.object({
  params: idParams("id"),
  body: z.object({
    items: z
      .array(z.object({ tripItemId: uuid, quantity, unit }))
      .min(1, "Choose at least one item")
      .max(200)
      .refine((i) => new Set(i.map((x) => x.tripItemId)).size === i.length, "Each item can be confirmed once"),
  }),
});
export const updateTripSchema = z.object({ params: idParams("id"), body: z.object({ marketId: uuid, shoppedOn, notes: note(1000), reason }).partial() });
export const addTripItemSchema = z.object({ params: idParams("id"), body: line });
/** `item` swaps the line to another item, for when the wrong one was recorded. */
const otherItem = z.object(itemRef).refine(hasItemRef, ITEM_REF_ERROR);
export const correctTripItemSchema = z.object({ params: idParams("id", "itemId"), body: z.object({ item: otherItem, description, quantity, unit, totalPrice: money.nullable(), voided: z.boolean(), reason }).partial() });

/** Base64 of a JPEG, checked by its first bytes. The app shrinks photos first, so both fit the normal 1 MB body. */
const jpeg = (maxChars: number) =>
  z
    .string()
    .max(maxChars, "That photo is too large")
    .regex(/^\/9j\/[A-Za-z0-9+/]+={0,2}$/, "Send a JPEG photo")
    .transform((s) => Buffer.from(s, "base64"));
export const tripItemSchema = z.object({ params: idParams("id", "itemId") });
export const setPhotoSchema = z.object({ params: idParams("id", "itemId"), body: z.object({ data: jpeg(900_000), thumbnail: jpeg(40_000) }) });

export const daySchema = z.object({ params: z.object({ date: isoDate }) });
export const reviewItemSchema = z.object({ params: idParams("id", "itemId"), body: z.object({ rating: z.enum(RATINGS, { message: "Choose good, okay or bad" }), note: note(300) }) });

const service = z.object({
  name: trimmed(1, 60),
  description,
  totalPrice: money.nullish(),
  tripItemIds: z
    .array(uuid)
    .min(1, "Choose at least one item")
    .max(200)
    .transform((ids) => [...new Set(ids)]),
});
export const addServiceSchema = z.object({ params: idParams("id"), body: service });
export const updateServiceSchema = z.object({ params: idParams("id", "serviceId"), body: service });
export const serviceIdSchema = z.object({ params: idParams("id", "serviceId") });

export type SetPhotoInput = z.infer<typeof setPhotoSchema>["body"];
export type ReviewItemInput = z.infer<typeof reviewItemSchema>["body"];
export type ServiceInput = z.infer<typeof service>;
export type ListTripsQuery = z.infer<typeof listTripsSchema>["query"];
export type CreateTripInput = z.infer<typeof createTripSchema>["body"];
export type CompleteListInput = z.infer<typeof completeListSchema>["body"];
export type StockTripInput = z.infer<typeof stockTripSchema>["body"];
export type UpdateTripInput = z.infer<typeof updateTripSchema>["body"];
export type AddTripItemInput = z.infer<typeof addTripItemSchema>["body"];
export type CorrectTripItemInput = z.infer<typeof correctTripItemSchema>["body"];
