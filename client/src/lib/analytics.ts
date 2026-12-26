import type { BeforeSend } from "@vercel/analytics/react"
import { matchRoutes } from "react-router-dom"
import { router } from "../router"

/** Counts pages, not records: /invite/abc is sent as /invite/:token, because that token lets someone join a household. */
export const hideIds: BeforeSend = (event) => {
  const url = new URL(event.url)
  const pattern = matchRoutes(router.routes, url.pathname)?.at(-1)?.route.path
  return { ...event, url: url.origin + (pattern?.startsWith("/") ? pattern : "/not-found") }
}
