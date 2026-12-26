import { lazy, Suspense } from "react"
import { Navigate, Outlet, useLocation } from "react-router-dom"
import { scopeOf, useAuth } from "../../contexts/AuthContext"
import { useCan } from "../../hooks/useCan"
import { installed } from "../../hooks/useInstallApp"
import { sessionStore } from "../../lib/session"
import type { Permission } from "../../types/member.types"
import { ROLE_LABELS } from "../../utils/roles"
import { Button, ButtonLink } from "../shared/Button"
import { Page } from "../shared/Layout"
import { EmptyState, ErrorState, Spinner } from "../shared/States"

const loadLanding = () => import("../../pages/LandingPage")
const LandingPage = lazy(loadLanding)
// Fetched alongside the first route, so a new visitor doesn't wait for one and then the other.
if (!sessionStore.get() && window.location.pathname === "/") void loadLanding()

export function RequireAuth() {
  const { status, me, error, retry, signOut } = useAuth()
  const location = useLocation()
  // The front door introduces the app. Someone who installed it already knows it, so they go straight to signing in.
  if (status === "signedOut" && location.pathname === "/" && !installed())
    return (
      <Suspense fallback={<Spinner />}>
        <LandingPage />
      </Suspense>
    )
  if (status === "signedOut") return <Navigate to="/sign-in" replace state={{ from: location.pathname + location.search }} />
  if (status === "error")
    return (
      <main className="mx-auto grid min-h-dvh max-w-md place-content-center gap-3 p-4">
        <ErrorState message={error ?? "Please try again."} onRetry={retry} />
        <Button variant="ghost" onClick={() => void signOut()} data-cy="sign-out">
          Sign out
        </Button>
      </main>
    )
  if (!me) return <Spinner label="Opening your household" />
  // Keyed by household and role, so switching to sample data or being made a manager starts every screen afresh.
  return <Outlet key={scopeOf(me)} />
}

/** Pages a role can't use. The menus leave them out; this is for old links. */
export function RequirePermission({ permission }: { permission: Permission }) {
  const { me } = useAuth()
  if (useCan()(permission)) return <Outlet />
  return (
    <Page narrow>
      <EmptyState title="This page isn't part of your role" message={`You're a ${ROLE_LABELS[me!.role]} in ${me!.household.name}. An owner can change that in Settings.`} action={<ButtonLink to="/">Go home</ButtonLink>} />
    </Page>
  )
}

export function PublicOnly() {
  const { status } = useAuth()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  if (status === "signedIn" || status === "loading") return <Navigate to={from ?? "/"} replace />
  return <Outlet />
}
