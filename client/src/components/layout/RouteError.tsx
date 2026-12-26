import { useEffect } from "react"
import { useRouteError } from "react-router-dom"
import { cn } from "../../utils/cn"
import { Button, ButtonLink } from "../shared/Button"

/** A screen that crashed, or one whose code couldn't download (offline, or a new version was just released). */
export function RouteError({ inShell }: { inShell?: boolean }) {
  const error = useRouteError()
  useEffect(() => console.error(error), [error])
  return (
    <main className={cn("mx-auto grid max-w-md place-content-center gap-4 p-6 text-center", inShell ? "min-h-[60dvh]" : "min-h-dvh")}>
      <h1 className="font-display text-2xl font-semibold">This screen didn't open</h1>
      <p className="text-sm text-fg-muted">Your records are safe. Check your connection, then load the page again.</p>
      <div className="flex justify-center gap-2.5">
        <Button onClick={() => window.location.reload()} data-cy="reload">
          Load again
        </Button>
        <ButtonLink to="/" variant="secondary" reloadDocument>
          Go home
        </ButtonLink>
      </div>
    </main>
  )
}
