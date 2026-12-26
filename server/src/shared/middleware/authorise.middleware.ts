import type { NextFunction, Request, Response } from "express";
import { can, type Permission } from "../../config/permissions";
import { AppError } from "../errors/AppError";

/** Route guard: what kind of thing may the caller do. Household scope in the service decides which record. */
export const authorise = (permission: Permission) => {
  const guard = (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(AppError.unauthorised());
    return next(can(req.user, permission) ? undefined : AppError.forbidden());
  };
  return Object.assign(guard, { permission });
};
