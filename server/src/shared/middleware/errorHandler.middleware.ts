import type { NextFunction, Request, Response } from "express";
import { logger } from "../../infrastructure/logger/logger";
import { AppError } from "../errors/AppError";
import { ApiResponse } from "../response/apiResponse";

const CONNECTION_ERRORS = new Set(["ECONNREFUSED", "ECONNRESET", "ENOTFOUND", "ETIMEDOUT", "EAI_AGAIN", "57P01", "53300", "08006", "08001"]);

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json(ApiResponse.error("Route not found", 404));
}

/** Backend Guide §12.2: only AppError messages reach the client. */
export function globalErrorHandler(err: unknown, req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) return next(err);
  const send = (status: number, message: string, errors: unknown[] = []) => {
    res.status(status).json(ApiResponse.error(message, status, errors));
  };
  if (err instanceof AppError) return void res.status(err.statusCode).json(ApiResponse.error(err.message, err.statusCode, err.errors, err.data));

  const e = err as { type?: string; code?: string; message?: string; driverError?: { code?: string } };
  if (e.type === "entity.parse.failed") return send(400, "Malformed JSON body");
  if (e.type === "entity.too.large") return send(413, "Request body is too large");
  const code = e.driverError?.code ?? e.code;
  if (code === "23505") return send(409, "This record already exists");
  if (code === "23503") return send(422, "A referenced record does not exist");
  logger.error({ err, requestId: req.requestId, route: `${req.method} ${req.path}` }, "request failed");
  if ((code && CONNECTION_ERRORS.has(code)) || /timeout exceeded when trying to connect|Connection terminated/i.test(e.message ?? "")) {
    res.setHeader("Retry-After", "30");
    return send(503, "Service temporarily unavailable. Try again in a moment.");
  }
  return send(500, "Internal server error");
}
