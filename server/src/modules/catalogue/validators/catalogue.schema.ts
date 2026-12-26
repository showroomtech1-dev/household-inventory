import { z } from "zod";
import { paginationQuery } from "../../../shared/pagination/paginate";
import { idParams, trimmed, unit, uuid } from "../../../shared/utils/zod";

export const listItemsSchema = z.object({ query: z.object({ ...paginationQuery, search: z.string().trim().max(100).optional(), categoryId: uuid.optional() }) });
export const updateItemSchema = z.object({ params: idParams("id"), body: z.object({ name: trimmed(1, 120), categoryId: uuid.nullable(), defaultUnit: unit }).partial() });
export const createCategorySchema = z.object({ body: z.object({ name: trimmed(2, 60) }) });
export const updateCategorySchema = z.object({ params: idParams("id"), body: z.object({ name: trimmed(2, 60) }) });
export const categoryIdSchema = z.object({ params: idParams("id") });

export type ListItemsQuery = z.infer<typeof listItemsSchema>["query"];
export type UpdateItemInput = z.infer<typeof updateItemSchema>["body"];
