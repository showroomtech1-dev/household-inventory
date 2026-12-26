import { wrapCall } from "../transport/http"

export const HealthEndpoints = {
  check: () => wrapCall("GET", "/health"),
}
