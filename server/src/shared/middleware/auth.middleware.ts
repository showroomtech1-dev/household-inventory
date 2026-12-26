import type { NextFunction, Request, Response } from "express";
import { AuthService } from "../../modules/accounts/services/auth.service";
import { AppError } from "../errors/AppError";

/** Verifies the access token and loads the person. Mounted once in app.ts (Backend Guide §14.1). */
export async function authMiddleware(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  if (scheme !== "Bearer" || !token) throw AppError.unauthorised();
  req.user = await AuthService.Instance.authenticate(token);
  next();
}
