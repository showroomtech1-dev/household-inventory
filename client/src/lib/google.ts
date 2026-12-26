const SRC = "https://accounts.google.com/gsi/client"

interface GoogleId {
  initialize: (config: { client_id: string; callback: (r: { credential: string }) => void }) => void
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } }
  }
}
export const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ""
let loading: Promise<GoogleId> | null = null

export function loadGoogle(): Promise<GoogleId> {
  loading ??= new Promise<GoogleId>((resolve, reject) => {
    const script = document.createElement("script")
    script.src = SRC
    script.async = true
    script.onload = () => (window.google ? resolve(window.google.accounts.id) : reject(new Error("Google sign-in didn't start")))
    script.onerror = () => reject(new Error("Google sign-in couldn't load"))
    document.head.append(script)
  }).catch((err: unknown) => {
    loading = null
    throw err
  })
  return loading
}
