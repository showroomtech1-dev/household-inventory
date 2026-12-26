import type { ValidationError } from "../types/api.types"

export class ApiError extends Error {
  constructor(
    message: string,
    /** 0 when the API couldn't be reached at all. */
    public readonly statusCode: number,
    public readonly errors: ValidationError[] = [],
    /** A code to act on, such as `no_key`, when the API gives one. */
    public readonly reason: string | null = null,
  ) {
    super(message)
    this.name = "ApiError"
  }
}
