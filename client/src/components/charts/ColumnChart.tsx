import { useState } from "react"
import { useWidth } from "../../hooks/useWidth"
import { cn } from "../../utils/cn"
import { niceTicks } from "./scale"
import { ChartTable } from "./ChartTable"
import { ChartTooltip } from "./Tooltip"

export interface Column {
  key: string
  /** Under the column. */
  label: string
  /** In the tooltip and table. */
  name: string
  value: number
  detail?: string
}
interface Props {
  title: string
  data: Column[]
  format: (n: number) => string
  axisFormat: (n: number) => string
  height?: number
  /** Column headings for the table view. */
  headings: [string, string]
}
const TOP = 24
const BOTTOM = 24

/** One measure over a few periods. The last column is labelled; the rest answer on hover, focus or tap, and in the table. */
export function ColumnChart({ title, data, format, axisFormat, height = 190, headings }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)
  const ticks = niceTicks(Math.max(...data.map((d) => d.value), 0), 3)
  const top = ticks[ticks.length - 1]
  const left = Math.max(...ticks.map((t) => axisFormat(t).length)) * 6.6 + 10
  const plot = height - TOP - BOTTOM
  const band = Math.max(0, width - left) / Math.max(1, data.length)
  const bar = Math.min(24, band * 0.6)
  const y = (v: number) => TOP + plot - (v / top) * plot
  const x = (i: number) => left + band * i + band / 2
  const last = data.length - 1
  const everyLabel = band >= 30 ? 1 : Math.ceil(30 / Math.max(band, 1))
  const shown = active !== null ? data[active] : null

  return (
    <figure className="min-w-0">
      <div ref={ref} className="relative" style={{ height }}>
        {width > 0 && (
          <svg width={width} height={height} role="group" aria-label={title}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={left} x2={width} y1={y(t)} y2={y(t)} className="stroke-chart-grid" />
                <text x={left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-fg-subtle text-[11px] tabular-nums">
                  {axisFormat(t)}
                </text>
              </g>
            ))}
            {data.map((d, i) => {
              const h = Math.max(0, TOP + plot - y(d.value))
              const r = Math.min(4, h)
              return (
                // A focusable mark: keyboard and touch get the same reading as the mouse.
                <g
                  key={d.key}
                  tabIndex={0}
                  role="img"
                  aria-label={`${d.name}: ${format(d.value)}${d.detail ? `, ${d.detail}` : ""}`}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="outline-none"
                >
                  <rect x={left + band * i} y={TOP} width={band} height={plot} fill="transparent" />
                  {h > 0 && (
                    <path d={`M${x(i) - bar / 2},${TOP + plot}v${-(h - r)}q0,${-r} ${r},${-r}h${bar - 2 * r}q${r},0 ${r},${r}v${h - r}z`} className={cn("fill-chart-1 transition-opacity", active !== null && active !== i && "opacity-45")} />
                  )}
                  {i === last && active === null && d.value > 0 && (
                    <text x={Math.min(x(i), width - axisFormat(d.value).length * 3.6)} y={y(d.value) - 8} textAnchor="middle" className="fill-fg text-xs font-bold">
                      {axisFormat(d.value)}
                    </text>
                  )}
                  {(last - i) % everyLabel === 0 && (
                    <text x={x(i)} y={height - 7} textAnchor="middle" className="fill-fg-muted text-[11px]">
                      {d.label}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
        )}
        {shown && (
          <ChartTooltip x={x(active!)} y={y(shown.value)} width={width} value={format(shown.value)}>
            {shown.name}
            {shown.detail && <span className="block">{shown.detail}</span>}
          </ChartTooltip>
        )}
      </div>
      <ChartTable caption={title} headings={headings} rows={data.map((d) => ({ key: d.key, cells: [d.name, format(d.value)] }))} />
    </figure>
  )
}
