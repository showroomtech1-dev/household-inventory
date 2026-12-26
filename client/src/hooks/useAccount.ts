import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { AccountEndpoints, AuthEndpoints, SampleEndpoints } from "../endpoints/account.endpoints"
import type { Me, RegisterInput, SessionTokens, UpdateMeInput } from "../types/auth.types"
import { browserTimeZone } from "../utils/formatDate"
import { useApiMutation } from "./useApi"

/** Sign-in forms show their own errors, so nothing here toasts one. */
export function useSignIn() {
  const { signIn } = useAuth()
  const done = { silentError: true, onSuccess: (tokens: SessionTokens) => signIn(tokens) }
  return {
    login: useApiMutation(AuthEndpoints.login, done),
    google: useApiMutation((credential: string) => AuthEndpoints.google({ credential, timeZone: browserTimeZone() }), done),
    register: useApiMutation((v: Omit<RegisterInput, "timeZone">) => AuthEndpoints.register({ ...v, timeZone: browserTimeZone() }), { silentError: true }),
    verify: useApiMutation(AuthEndpoints.verifyEmail, done),
    resend: useApiMutation(AuthEndpoints.resendCode, { silentError: true, success: "If that account needs a code, it's on its way" }),
    forgot: useApiMutation(AuthEndpoints.forgotPassword, { silentError: true }),
    reset: useApiMutation(AuthEndpoints.resetPassword, done),
  }
}

export function useAccount() {
  const { setMe } = useAuth()
  const keep = (me: Me) => setMe(me)
  return {
    updateMe: useApiMutation((v: UpdateMeInput) => AccountEndpoints.update(v), { success: "Profile saved", onSuccess: keep }),
    updateHousehold: useApiMutation(AccountEndpoints.updateHousehold, { success: "Household saved", onSuccess: keep, invalidate: [["households"]] }),
    setPassword: useApiMutation(AccountEndpoints.setPassword, { success: "Password saved", silentError: true, invalidate: [["me"]] }),
  }
}

/** Sample records live in a household of their own, so switching never touches real ones. */
export function useSample() {
  const { setMe } = useAuth()
  const navigate = useNavigate()
  const go = (me: Me) => {
    navigate("/")
    setMe(me)
  }
  return {
    enter: useApiMutation(SampleEndpoints.enter, { success: "You're viewing sample data", onSuccess: go }),
    exit: useApiMutation(SampleEndpoints.exit, { success: "Back in your own household", onSuccess: go }),
    remove: useApiMutation(SampleEndpoints.remove, { success: "Sample data deleted", onSuccess: setMe }),
  }
}
