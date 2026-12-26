import type { Request } from "express";
import type { ZodTypeAny, z } from "zod";
import { AppError } from "../errors/AppError";
import type { Actor } from "./actor";

/** Typed access to validated input (Backend Guide §6). */
export function input<S extends ZodTypeAny>(req: Request, _schema: S): z.infer<S> {
  if (req.validated === undefined) throw new Error("Route is missing validate()");
  return req.validated as z.infer<S>;
}

export function authUser(req: Request): Actor {
  if (!req.user) throw AppError.unauthorised();
  return req.user;
}
