import type { SessionTokens } from "../types/auth.types"

const KEY = "hs-session"
type Listener = (tokens: SessionTokens | null) => void
const listeners = new Set<Listener>()

function read(): SessionTokens | null {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed = raw ? (JSON.parse(raw) as Partial<SessionTokens>) : null
    return parsed?.accessToken && parsed.refreshToken ? { accessToken: parsed.accessToken, refreshToken: parsed.refreshToken } : null
  } catch {
    return null
  }
}
let current = read()

/** The signed-in session. Kept in memory as well, so the app still works for one visit when storage is blocked. */
export const sessionStore = {
  get: () => current,
  set(tokens: SessionTokens | null) {
    current = tokens
    try {
      if (tokens) localStorage.setItem(KEY, JSON.stringify(tokens))
      else localStorage.removeItem(KEY)
    } catch {
      // Storage is blocked; memory is enough until the tab closes.
    }
    listeners.forEach((l) => l(tokens))
  },
  /** Another tab may have rotated the tokens already. */
  reload() {
    current = read() ?? current
    return current
  },
  subscribe(listener: Listener) {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  },
}

window.addEventListener("storage", (e) => {
  if (e.key !== KEY) return
  current = read()
  listeners.forEach((l) => l(current))
})
