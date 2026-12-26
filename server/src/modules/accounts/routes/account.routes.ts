import { Router } from "express";
import { authorise } from "../../../shared/middleware/authorise.middleware";
import { codeEmailRateLimiter, signInRateLimiter } from "../../../shared/middleware/rateLimiter.middleware";
import { validate } from "../../../shared/middleware/validate.middleware";
import { AccountController as A } from "../controllers/account.controller";
import { AuthController as C } from "../controllers/auth.controller";
import * as s from "../validators/account.schema";

/** Public: mounted before the auth middleware, each with its own limiter. */
export const publicAuthRoutes = Router()
  .post("/auth/register", signInRateLimiter, codeEmailRateLimiter, validate(s.registerSchema), C.register)
  .post("/auth/verify-email", signInRateLimiter, validate(s.verifyEmailSchema), C.verifyEmail)
  .post("/auth/resend-code", codeEmailRateLimiter, validate(s.emailOnlySchema), C.resendCode)
  .post("/auth/login", signInRateLimiter, validate(s.loginSchema), C.login)
  .post("/auth/google", signInRateLimiter, validate(s.googleSchema), C.google)
  .post("/auth/forgot-password", codeEmailRateLimiter, validate(s.emailOnlySchema), C.forgotPassword)
  .post("/auth/reset-password", signInRateLimiter, validate(s.resetPasswordSchema), C.resetPassword)
  .post("/auth/refresh", validate(s.refreshSchema), C.refresh);

export const accountRoutes = Router()
  .post("/auth/logout", authorise("account.manage"), C.logout)
  .get("/account/me", authorise("account.manage"), A.me)
  .patch("/account/me", authorise("account.manage"), validate(s.updateMeSchema), A.updateMe)
  .post("/account/password", authorise("account.manage"), validate(s.changePasswordSchema), A.changePassword)
  .patch("/account/household", authorise("household.manage"), validate(s.updateHouseholdSchema), A.updateHousehold);
