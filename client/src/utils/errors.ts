import type { ValidationError } from "../types/api.types"
import { ApiError } from "../transport/ApiError"

export const errorMessage = (err: unknown): string => (err instanceof Error && err.message ? err.message : "Something went wrong. Please try again.")
export const fieldErrors = (err: unknown): ValidationError[] => (err instanceof ApiError ? err.errors : [])
export const statusCode = (err: unknown): number => (err instanceof ApiError ? err.statusCode : 0)
export const failureReason = (err: unknown): string | null => (err instanceof ApiError ? err.reason : null)
/** Worth trying again by itself: no connection, a timeout, or a server that is restarting. */
export const isTemporary = (err: unknown): boolean => {
  const code = statusCode(err)
  return code === 0 || code === 408 || code === 429 || code >= 500
}
