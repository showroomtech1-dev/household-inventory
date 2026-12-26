import type { Request, Response } from "express";
import { authUser, input } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { AuthService } from "../services/auth.service";
import { SessionService } from "../services/session.service";
import * as s from "../validators/account.schema";

const auth = AuthService.Instance;

export class AuthController {
  static async register(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.registerSchema);
    res.status(201).json(ApiResponse.created("We've emailed you a code", await auth.register(body)));
  }
  static async verifyEmail(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.verifyEmailSchema);
    res.json(ApiResponse.ok("Email verified", await auth.verifyEmail(body.email, body.code)));
  }
  static async resendCode(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.emailOnlySchema);
    await auth.resendCode(body.email, "verify_email");
    res.json(ApiResponse.ok("If that account needs a code, it's on its way", null));
  }
  static async login(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.loginSchema);
    res.json(ApiResponse.ok("Signed in", await auth.login(body.email, body.password)));
  }
  static async google(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.googleSchema);
    res.json(ApiResponse.ok("Signed in", await auth.loginWithGoogle(body.credential, body.timeZone)));
  }
  static async forgotPassword(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.emailOnlySchema);
    await auth.resendCode(body.email, "reset_password");
    res.json(ApiResponse.ok("If that email has an account, a code is on its way", null));
  }
  static async resetPassword(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.resetPasswordSchema);
    res.json(ApiResponse.ok("Password changed", await auth.resetPassword(body.email, body.code, body.password)));
  }
  static async refresh(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.refreshSchema);
    res.json(ApiResponse.ok("Session refreshed", await SessionService.Instance.refresh(body.refreshToken)));
  }
  static async logout(req: Request, res: Response): Promise<void> {
    await SessionService.Instance.end(authUser(req).sessionId);
    res.json(ApiResponse.ok("Signed out", null));
  }
}
