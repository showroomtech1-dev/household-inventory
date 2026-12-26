import { z } from "zod";
import { paginationQuery } from "../../../shared/pagination/paginate";
import { idParams, uuid } from "../../../shared/utils/zod";

export const PRICE_SORTS = ["recent", "increase", "decrease", "name"] as const;
export const listPricesSchema = z.object({
  query: z.object({ ...paginationQuery, search: z.string().trim().max(100).optional(), categoryId: uuid.optional(), sort: z.enum(PRICE_SORTS).default("recent") }),
});
export const itemPricesSchema = z.object({ params: idParams("itemId") });
export type ListPricesQuery = z.infer<typeof listPricesSchema>["query"];
