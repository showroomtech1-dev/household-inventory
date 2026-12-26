import { Navigate, Outlet, useLocation } from "react-router-dom"
import { useAuth } from "../../contexts/AuthContext"
import { Button } from "../shared/Button"
import { ErrorState, Spinner } from "../shared/States"

export function RequireAuth() {
  const { status, me, error, retry, signOut } = useAuth()
  const location = useLocation()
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
  // Keyed by household, so switching to sample data starts every screen afresh.
  return <Outlet key={me.household.id} />
}

export function PublicOnly() {
  const { status } = useAuth()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  if (status === "signedIn" || status === "loading") return <Navigate to={from ?? "/"} replace />
  return <Outlet />
}
