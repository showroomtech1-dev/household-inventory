import type { StockStatus } from "../../types/catalogue.types"
import { cn } from "../../utils/cn"

const FILL: Record<StockStatus, { y: number; height: number } | null> = { in_stock: { y: 10, height: 10 }, running_low: { y: 16.5, height: 3.5 }, finished: null }
const COLOUR: Record<StockStatus, string> = { in_stock: "text-success", running_low: "text-warning", finished: "text-danger" }

/** The app's mark for stock: a full jar, a nearly empty one, or an empty one. Its shape says as much as its colour. */
export function Jar({ status, className }: { status: StockStatus; className?: string }) {
  const fill = FILL[status]
  return (
    <svg viewBox="0 0 24 24" className={cn("size-5 shrink-0", COLOUR[status], className)} aria-hidden>
      <rect x="6.5" y="1.75" width="11" height="3.5" rx="1.2" fill="currentColor" />
      <path d="M7 6.75h10c1.8 1.2 2.75 3 2.75 5v7.5a3 3 0 0 1-3 3H7.25a3 3 0 0 1-3-3v-7.5c0-2 .95-3.8 2.75-5Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeDasharray={status === "finished" ? "2.6 2" : undefined} />
      {fill && <rect x="6.6" y={fill.y} width="10.8" height={fill.height} rx="1.3" fill="currentColor" />}
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-9 shrink-0", className)} aria-hidden>
      <rect width="64" height="64" rx="15" fill="#8a1f4b" />
      <rect x="19" y="11" width="26" height="8" rx="3" fill="#fff" />
      <path d="M20 23h24c4 3 6 7 6 11v12a7 7 0 0 1-7 7H21a7 7 0 0 1-7-7V34c0-4 2-8 6-11Z" fill="#fff" />
      <path d="M19 37h26v8a3 3 0 0 1-3 3H22a3 3 0 0 1-3-3Z" fill="#f2b72e" />
    </svg>
  )
}
