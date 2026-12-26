import type { ReactNode } from "react"

/** Sits above its mark and stays inside the chart. The value leads; what it is follows. */
export function ChartTooltip({ x, y, width, value, children }: { x: number; y: number; width: number; value: string; children: ReactNode }) {
  const half = 82
  const left = Math.min(Math.max(x, half), Math.max(half, width - half))
  return (
    <div className="pointer-events-none absolute z-10 w-max max-w-41 -translate-x-1/2 -translate-y-full rounded-xl border border-line bg-surface px-3 py-2 text-center shadow-pop" style={{ left, top: Math.max(y - 10, 46) }}>
      <div className="text-sm font-bold text-fg">{value}</div>
      <div className="text-xs text-fg-muted">{children}</div>
    </div>
  )
}
