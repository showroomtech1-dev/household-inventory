import { z } from "zod";
import { PAGINATION } from "../../config/constants";
import type { PaginationMeta } from "../response/apiResponse";

export const paginationQuery = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(PAGINATION.maxLimit).default(PAGINATION.defaultLimit),
};

export interface PageParams {
  page: number;
  limit: number;
}
export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export const getOffset = ({ page, limit }: PageParams) => (page - 1) * limit;

/** COUNT runs only on page 1; later pages report total 0 and the client keeps the first total (Backend Guide §11). */
export function buildMeta(page: number, limit: number, total: number, resultCount: number): PaginationMeta {
  return { page, limit, total, totalPages: Math.ceil(total / limit), hasNext: page === 1 ? total > resultCount : resultCount === limit, hasPrev: page > 1 };
}
