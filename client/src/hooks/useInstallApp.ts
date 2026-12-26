import { useSyncExternalStore } from "react"
import { canPromptInstall, onInstallChange } from "../lib/pwa"

/** Opened from the home screen rather than in a browser tab. */
export const installed = () => window.matchMedia("(display-mode: standalone)").matches || ("standalone" in navigator && Boolean(navigator.standalone))
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.userAgent.includes("Mac") && navigator.maxTouchPoints > 1)

/** "prompt": the browser can install it · "ios": Share menu steps · null: installed already, or not possible here. */
export function useInstallApp(): "prompt" | "ios" | null {
  const promptable = useSyncExternalStore(onInstallChange, canPromptInstall)
  if (installed()) return null
  if (promptable) return "prompt"
  return isIos() ? "ios" : null
}
