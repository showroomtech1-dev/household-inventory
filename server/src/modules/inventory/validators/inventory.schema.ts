import { z } from "zod";
import { paginationQuery } from "../../../shared/pagination/paginate";
import { hasItemRef, idParams, ITEM_REF_ERROR, itemRef, note, quantity, stockQuantity, trimmed, unit, uuid } from "../../../shared/utils/zod";
import { STOCK_STATUSES } from "../dto/inventory.dto";

export const listInventorySchema = z.object({
  query: z.object({ ...paginationQuery, status: z.enum(STOCK_STATUSES).optional(), categoryId: uuid.optional(), search: z.string().trim().max(100).optional() }),
});
export const addInventorySchema = z.object({
  body: z.object({ ...itemRef, quantity: stockQuantity, unit, minQuantity: stockQuantity.nullish(), note: note(300) }).refine(hasItemRef, ITEM_REF_ERROR),
});
export const updateInventorySchema = z.object({
  params: idParams("id"),
  body: z.object({ name: trimmed(1, 120).optional(), categoryId: uuid.nullish(), quantity: stockQuantity, unit, minQuantity: stockQuantity.nullable(), note: note(300) }),
});
/** `add` and `use` change the current amount; the unit may be any that converts (add 500 g to a stock kept in kg). */
export const adjustInventorySchema = z.object({ params: idParams("id"), body: z.object({ mode: z.enum(["add", "use"]), quantity, unit, note: note(300) }) });
export const flagInventorySchema = z.object({ params: idParams("id"), body: z.object({ status: z.enum(["running_low", "finished"]) }) });
export const inventoryIdSchema = z.object({ params: idParams("id") });
export const inventoryHistorySchema = z.object({ params: idParams("id"), query: z.object(paginationQuery) });

export type ListInventoryQuery = z.infer<typeof listInventorySchema>["query"];
export type AddInventoryInput = z.infer<typeof addInventorySchema>["body"];
export type UpdateInventoryInput = z.infer<typeof updateInventorySchema>["body"];
export type AdjustInventoryInput = z.infer<typeof adjustInventorySchema>["body"];
