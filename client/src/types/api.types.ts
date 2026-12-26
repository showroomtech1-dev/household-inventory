export interface ValidationError {
  field: string
  message: string
}
export interface PaginationMeta {
  page: number
  limit: number
  /** Counted on page 1 only. */
  total: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}
export interface ApiResponse<T = null> {
  success: boolean
  message: string
  statusCode: number
  data: T | null
  errors: ValidationError[]
  meta?: PaginationMeta
}
export interface ListParams {
  page?: number
  limit?: number
  search?: string
}
export type Id = string
/** ISO-8601 timestamp in UTC. */
export type ISODateTime = string
/** A calendar day, e.g. 2026-12-20, with no time zone. */
export type ISODay = string
