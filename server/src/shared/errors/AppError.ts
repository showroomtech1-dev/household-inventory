export interface FieldError {
  field: string;
  message: string;
}

/** Domain errors: the only messages that may reach a client (Backend Guide §12). */
export class AppError extends Error {
  /** Machine-readable extras sent as `data`, so a client can branch without reading the message. */
  readonly data: Record<string, unknown> | null = null;
  constructor(
    public readonly message: string,
    public readonly statusCode = 400,
    public readonly errors: unknown[] = [],
  ) {
    super(message);
    this.name = "AppError";
  }
  static badRequest(message: string, errors?: unknown[]) {
    return new AppError(message, 400, errors);
  }
  static unauthorised(message = "Unauthorised") {
    return new AppError(message, 401);
  }
  static forbidden(message = "Forbidden", errors?: unknown[]) {
    return new AppError(message, 403, errors);
  }
  static notFound(message = "Not found") {
    return new AppError(message, 404);
  }
  static conflict(message: string, errors?: unknown[]) {
    return new AppError(message, 409, errors);
  }
  static unprocessable(message: string, errors?: FieldError[]) {
    return new AppError(message, 422, errors);
  }
  static unavailable(message: string) {
    return new AppError(message, 503);
  }
}
