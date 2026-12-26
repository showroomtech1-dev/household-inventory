import { useEffect, useRef, useState } from "react"
import { useSignIn } from "../../hooks/useAccount"
import { googleClientId, loadGoogle } from "../../lib/google"
import { FormError } from "../shared/Alert"

/** Google draws its own button. Hidden when the app has no Google client id. */
export function GoogleButton() {
  const { google } = useSignIn()
  const { run } = google
  const holder = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!googleClientId) return
    let live = true
    loadGoogle()
      .then((id) => {
        if (!live || !holder.current) return
        id.initialize({ client_id: googleClientId, callback: ({ credential }) => run(credential) })
        holder.current.replaceChildren()
        id.renderButton(holder.current, { theme: "outline", size: "large", text: "continue_with", shape: "rectangular", logo_alignment: "center", width: Math.min(384, holder.current.clientWidth) })
      })
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [run])

  if (!googleClientId) return null
  return (
    <div className="space-y-3">
      <div ref={holder} className="flex min-h-11 justify-center scheme-light" data-cy="google-sign-in" />
      {failed && <p className="text-center text-xs text-fg-muted">Google sign-in couldn't load. Use your email below.</p>}
      {google.loading && <p className="text-center text-xs text-fg-muted">Signing you in…</p>}
      <FormError message={google.error} />
      <div className="flex items-center gap-3 py-2 text-xs text-fg-subtle">
        <span className="h-px flex-1 bg-line-strong" />
        or use your email
        <span className="h-px flex-1 bg-line-strong" />
      </div>
    </div>
  )
}
