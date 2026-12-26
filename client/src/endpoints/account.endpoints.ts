import { wrapCall } from "../transport/http"
import type { Me, RegisterInput, SessionTokens, UpdateMeInput } from "../types/auth.types"

export const AuthEndpoints = {
  register: (payload: RegisterInput) => wrapCall<{ email: string }>("POST", "/auth/register", payload),
  verifyEmail: (payload: { email: string; code: string }) => wrapCall<SessionTokens>("POST", "/auth/verify-email", payload),
  resendCode: (email: string) => wrapCall("POST", "/auth/resend-code", { email }),
  login: (payload: { email: string; password: string }) => wrapCall<SessionTokens>("POST", "/auth/login", payload),
  google: (payload: { credential: string; timeZone?: string }) => wrapCall<SessionTokens>("POST", "/auth/google", payload),
  forgotPassword: (email: string) => wrapCall("POST", "/auth/forgot-password", { email }),
  resetPassword: (payload: { email: string; code: string; password: string }) => wrapCall<SessionTokens>("POST", "/auth/reset-password", payload),
  logout: () => wrapCall("POST", "/auth/logout"),
}

export const AccountEndpoints = {
  me: () => wrapCall<Me>("GET", "/account/me"),
  update: (payload: UpdateMeInput) => wrapCall<Me>("PATCH", "/account/me", payload),
  updateHousehold: (payload: { name?: string; currency?: string }) => wrapCall<Me>("PATCH", "/account/household", payload),
  setPassword: (payload: { currentPassword?: string; password: string }) => wrapCall("POST", "/account/password", payload),
}

/** The first visit writes several months of sample records, which takes a few seconds. */
export const SampleEndpoints = {
  enter: () => wrapCall<Me>("POST", "/sample/enter", undefined, { timeout: 90_000 }),
  exit: () => wrapCall<Me>("POST", "/sample/exit"),
  remove: () => wrapCall<Me>("DELETE", "/sample", undefined, { timeout: 60_000 }),
}
