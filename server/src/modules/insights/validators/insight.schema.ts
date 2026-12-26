import { z } from "zod";
import { isoDate, uuid } from "../../../shared/utils/zod";

export const suggestionsSchema = z.object({ query: z.object({ listId: uuid.optional() }) });
export const reportSchema = z.object({
  query: z.object({ from: isoDate, to: isoDate, marketId: uuid.optional(), categoryId: uuid.optional() }).refine((q) => q.from <= q.to, { message: "The start date must be before the end date", path: ["from"] }),
});
export type ReportQuery = z.infer<typeof reportSchema>["query"];
