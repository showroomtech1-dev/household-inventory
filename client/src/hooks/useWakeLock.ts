import { useEffect } from "react"

/** Keeps the screen on while a list is being shopped, where the phone allows it. */
export function useWakeLock() {
  useEffect(() => {
    if (!("wakeLock" in navigator)) return
    let lock: WakeLockSentinel | null = null
    let live = true
    const request = async () => {
      if (document.visibilityState !== "visible") return
      try {
        const next = await navigator.wakeLock.request("screen")
        if (live) lock = next
        else void next.release()
      } catch {
        // Low battery, or not allowed. The screen dims as usual.
      }
    }
    const onVisible = () => void request()
    void request()
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      live = false
      document.removeEventListener("visibilitychange", onVisible)
      void lock?.release()
    }
  }, [])
}
