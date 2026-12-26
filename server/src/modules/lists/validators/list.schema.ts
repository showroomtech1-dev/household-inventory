import { z } from "zod";
import { MAX_LIST_ITEMS } from "../../../config/constants";
import { paginationQuery } from "../../../shared/pagination/paginate";
import { hasItemRef, idParams, isoDate, ITEM_REF_ERROR, itemRef, money, note, quantity, trimmed, unit, uuid } from "../../../shared/utils/zod";
import { PRIORITIES, SOURCES } from "../dto/list.dto";

const listFields = z.object({ name: trimmed(1, 120), marketId: uuid.nullable(), plannedFor: isoDate.nullable(), notes: note(500) }).partial();
const item = z
  .object({ ...itemRef, quantity: quantity.default(1), unit: unit.default("piece"), priority: z.enum(PRIORITIES).default("normal"), source: z.enum(SOURCES).default("manual"), note: note(300) })
  .refine(hasItemRef, ITEM_REF_ERROR);
/** A list id, or "current" for the newest active list (created when there is none). */
const listTarget = z.object({ id: z.union([z.literal("current"), uuid]) });

export const listListsSchema = z.object({ query: z.object({ ...paginationQuery, status: z.enum(["active", "completed"]).default("active") }) });
export const createListSchema = z.object({ body: listFields });
export const updateListSchema = z.object({ params: idParams("id"), body: listFields });
export const listIdSchema = z.object({ params: idParams("id") });
export const addListItemsSchema = z.object({ params: listTarget, body: z.object({ items: z.array(item).min(1, "Add at least one item").max(MAX_LIST_ITEMS) }) });
export const updateListItemSchema = z.object({
  params: idParams("id", "itemId"),
  body: z.object({ quantity, unit, priority: z.enum(PRIORITIES), note: note(300) }).partial(),
});
export const purchaseListItemSchema = z.object({
  params: idParams("id", "itemId"),
  body: z.discriminatedUnion("purchased", [z.object({ purchased: z.literal(true), quantity: quantity.optional(), unit: unit.optional(), totalPrice: money.nullish() }), z.object({ purchased: z.literal(false) })]),
});
export const listItemIdSchema = z.object({ params: idParams("id", "itemId") });

export type ListListsQuery = z.infer<typeof listListsSchema>["query"];
export type ListFieldsInput = z.infer<typeof createListSchema>["body"];
export type AddListItemInput = z.infer<typeof item>;
export type UpdateListItemInput = z.infer<typeof updateListItemSchema>["body"];
export type PurchaseInput = z.infer<typeof purchaseListItemSchema>["body"];
