import { Link } from "react-router-dom"

export interface BarRow {
  key: string
  label: string
  value: number
  /** Shown at the end of the row. */
  text: string
  detail?: string
  to?: string
}
/** Ranked bars with every value written out, so nothing depends on hovering. */
export function BarList({ rows, label }: { rows: BarRow[]; label: string }) {
  const max = Math.max(...rows.map((r) => r.value), 1)
  return (
    <ul aria-label={label} className="space-y-3.5">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            {r.to ? (
              <Link to={r.to} className="min-w-0 truncate font-medium text-fg hover:text-link hover:underline">
                {r.label}
              </Link>
            ) : (
              <span className="min-w-0 truncate font-medium text-fg">{r.label}</span>
            )}
            <span className="shrink-0 font-semibold text-fg tabular-nums">{r.text}</span>
          </div>
          <div className="mt-1.5 h-2" aria-hidden>
            <div className="h-full min-w-1 rounded-r-sm bg-chart-1" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
          {r.detail && <p className="mt-1 text-xs text-fg-muted">{r.detail}</p>}
        </li>
      ))}
    </ul>
  )
}
