import type { Actor } from "../shared/http/actor";

declare global {
  namespace Express {
    interface Request {
      user?: Actor;
      validated?: unknown;
      requestId?: string;
    }
  }
}
export {};
