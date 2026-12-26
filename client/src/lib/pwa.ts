interface InstallPromptEvent extends Event {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>
}
let installEvent: InstallPromptEvent | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Registers the offline page and catches the browser's install offer before React starts. */
export function initPwa() {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault()
    installEvent = e as InstallPromptEvent
    emit()
  })
  window.addEventListener("appinstalled", () => {
    installEvent = null
    emit()
  })
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch((err: unknown) => console.warn("Offline page unavailable", err))
    })
  }
}

export const canPromptInstall = () => installEvent !== null
export async function promptInstall(): Promise<boolean> {
  if (!installEvent) return false
  const { outcome } = await installEvent.prompt()
  installEvent = null
  emit()
  return outcome === "accepted"
}
export function onInstallChange(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
