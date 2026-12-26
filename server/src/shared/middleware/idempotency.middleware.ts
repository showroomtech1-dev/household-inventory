import { createHash } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { logger } from "../../infrastructure/logger/logger";
import { IdempotencyRepository } from "../../modules/idempotency/repositories/idempotency.repository";
import { AppError } from "../errors/AppError";
import { authUser } from "../http/request";

/** Replays the stored answer when a create is retried with the same Idempotency-Key, as happens on a patchy market connection (Backend Guide §27.1). */
export async function idempotent(req: Request, res: Response, next: NextFunction): Promise<void> {
  const key = req.headers["idempotency-key"];
  if (typeof key !== "string") return next();
  if (!/^[\w-]{8,100}$/.test(key)) throw AppError.badRequest("Invalid Idempotency-Key");
  const user = authUser(req);
  const keys = IdempotencyRepository.Instance;
  const hash = createHash("sha256")
    .update(`${req.method} ${req.path} ${user.householdId} ${JSON.stringify(req.body ?? {})}`)
    .digest("hex");

  if (!(await keys.claim(user.id, key, hash))) {
    const earlier = await keys.find(user.id, key);
    if (earlier && earlier.requestHash !== hash) throw AppError.conflict("This request was already used for something else");
    if (!earlier?.statusCode) throw AppError.conflict("This request is still being processed");
    res.setHeader("Idempotent-Replay", "true");
    res.status(earlier.statusCode).json(earlier.response);
    return;
  }

  // Store a success before replying, so an immediate retry is always a replay. A failure frees the key to try again.
  const send = res.json.bind(res);
  res.json = (body: unknown) => {
    const done = res.statusCode < 300 ? keys.complete(user.id, key, res.statusCode, body) : keys.release(user.id, key);
    done.catch((err: unknown) => logger.warn({ err }, "idempotency key not stored")).finally(() => send(body));
    return res;
  };
  next();
}
