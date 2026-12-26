import { z } from "zod";
import { paginationQuery } from "../../../shared/pagination/paginate";
import { idParams, note, trimmed } from "../../../shared/utils/zod";
import { MARKET_KINDS } from "../dto/market.dto";

const body = z.object({ name: trimmed(2, 120), kind: z.enum(MARKET_KINDS).default("open_market"), location: note(200), description: note(500) });

export const listMarketsSchema = z.object({ query: z.object({ ...paginationQuery, search: z.string().trim().max(100).optional() }) });
export const createMarketSchema = z.object({ body });
export const updateMarketSchema = z.object({ params: idParams("id"), body: body.partial() });
export const marketIdSchema = z.object({ params: idParams("id") });

export type ListMarketsQuery = z.infer<typeof listMarketsSchema>["query"];
export type MarketInput = z.infer<typeof createMarketSchema>["body"];
