import { useEffect } from "react"
import { HealthEndpoints } from "../endpoints/health.endpoints"

/** The API sleeps when nobody is using it. Waking it while a visitor reads means signing up doesn't have to wait. */
export function useWakeApi() {
  useEffect(() => {
    HealthEndpoints.check().catch(() => undefined)
  }, [])
}
