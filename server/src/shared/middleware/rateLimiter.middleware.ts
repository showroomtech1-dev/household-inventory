import { ipKeyGenerator, rateLimit, type Options } from "express-rate-limit";
import { env } from "../../config/env";
import { ApiResponse } from "../response/apiResponse";

const limiter = (minutes: number, limit: number, message: string, extra: Partial<Options> = {}) =>
  rateLimit({
    windowMs: minutes * 60_000,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip: () => env.isTest,
    handler: (_req, res) => {
      res.status(429).json(ApiResponse.error(message, 429));
    },
    ...extra,
  });

/** Generous: Market Mode sends one small request per tick, and a family often shares one address. */
export const apiRateLimiter = limiter(5, 900, "Too many requests. Wait a few minutes and try again.");
export const signInRateLimiter = limiter(15, 30, "Too many attempts. Wait 15 minutes and try again.");
/** Every route that calls an AI provider. Counted per person, so it must run after auth. */
export const aiRateLimiter = limiter(15, 30, "You've used AI a lot in the last few minutes. Wait 15 minutes and try again.", {
  keyGenerator: (req) => req.user?.id ?? ipKeyGenerator(req.ip ?? ""),
});
/** Each invitation emails somebody, so this one is counted per person and must run after auth. */
export const inviteRateLimiter = limiter(60, 20, "That's a lot of invitations. Wait an hour and try again.", {
  keyGenerator: (req) => req.user?.id ?? ipKeyGenerator(req.ip ?? ""),
});
export const inviteLookupRateLimiter = limiter(15, 60, "Too many attempts. Wait 15 minutes and try again.");
/** Codes are emailed, so this one is counted per address as well as being tight. */
export const codeEmailRateLimiter = limiter(15, 6, "Too many codes requested. Wait 15 minutes and try again.", {
  keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? "")}:${String((req.body as { email?: unknown })?.email ?? "").toLowerCase()}`,
});
