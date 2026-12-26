import { useQuery, useQueryClient } from "@tanstack/react-query"
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { AccountEndpoints, AuthEndpoints } from "../endpoints/account.endpoints"
import { pendingTicks } from "../lib/pendingTicks"
import { sessionStore } from "../lib/session"
import { unwrap } from "../transport/http"
import type { Me, SessionTokens } from "../types/auth.types"
import { errorMessage, statusCode } from "../utils/errors"
import { browserTimeZone } from "../utils/formatDate"

interface AuthValue {
  status: "loading" | "signedOut" | "signedIn" | "error"
  me: Me | null
  error: string | null
  timeZone: string
  currency: string
  signIn: (tokens: SessionTokens) => void
  signOut: () => Promise<void>
  /** Takes an updated account from the API. Changing household drops everything cached for the old one. */
  setMe: (me: Me) => void
  retry: () => void
}
const AuthContext = createContext<AuthValue | null>(null)

/** Everything cached was fetched for one household and role. A change in either makes the rest out of date. */
export const scopeOf = (me: Me) => `${me.household.id}:${me.role}`

const SIGN_OUT_WAIT_MS = 1200

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [hasSession, setHasSession] = useState(() => sessionStore.get() !== null)
  const dropIfMoved = useCallback(
    (me: Me) => {
      const before = queryClient.getQueryData<Me>(["me"])
      if (!before || scopeOf(before) === scopeOf(me)) return
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" && q.queryKey[0] !== "households" })
      // The person's list of households is the same in all of them, so the switcher stays on screen while it refreshes.
      void queryClient.invalidateQueries({ queryKey: ["households"] })
    },
    [queryClient],
  )
  const query = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const me = unwrap(await AccountEndpoints.me())
      dropIfMoved(me)
      return me
    },
    enabled: hasSession,
    staleTime: 60_000,
    // The household may have been switched on another device or tab since.
    refetchOnWindowFocus: "always",
  })
  const { refetch } = query

  useEffect(
    () =>
      sessionStore.subscribe((tokens) => {
        if (!tokens) queryClient.clear()
        setHasSession(tokens !== null)
      }),
    [queryClient],
  )
  // A session the API refuses even after a refresh (a disabled account, say) is over.
  useEffect(() => {
    if (query.error && statusCode(query.error) === 401) sessionStore.set(null)
  }, [query.error])

  const signIn = useCallback(
    (tokens: SessionTokens) => {
      queryClient.clear()
      sessionStore.set(tokens)
    },
    [queryClient],
  )
  const signOut = useCallback(async () => {
    // Ends the session on the server when it answers promptly. Slow, offline or expired, this device still signs out.
    const ended = AuthEndpoints.logout().catch(() => undefined)
    await Promise.race([ended, new Promise((done) => setTimeout(done, SIGN_OUT_WAIT_MS))])
    pendingTicks.clearAll()
    sessionStore.set(null)
  }, [])
  const setMe = useCallback(
    (me: Me) => {
      dropIfMoved(me)
      queryClient.setQueryData(["me"], me)
    },
    [queryClient, dropIfMoved],
  )

  const me = hasSession ? (query.data ?? null) : null
  const value = useMemo<AuthValue>(
    () => ({
      status: !hasSession ? "signedOut" : me ? "signedIn" : query.error ? "error" : "loading",
      me,
      error: query.error ? errorMessage(query.error) : null,
      timeZone: me?.timeZone ?? browserTimeZone(),
      currency: me?.household.currency ?? "NGN",
      signIn,
      signOut,
      setMe,
      retry: () => void refetch(),
    }),
    [hasSession, me, query.error, signIn, signOut, setMe, refetch],
  )
  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error("useAuth needs an AuthProvider")
  return value
}
