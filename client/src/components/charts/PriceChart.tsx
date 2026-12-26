import { useState, type KeyboardEvent, type PointerEvent } from "react"
import { useWidth } from "../../hooks/useWidth"
import type { PricePoint } from "../../types/price.types"
import { formatDay } from "../../utils/formatDate"
import { formatQuantity } from "../../utils/units"
import { ChartTable } from "./ChartTable"
import { niceTicks } from "./scale"
import { ChartTooltip } from "./Tooltip"

interface Props {
  title: string
  points: PricePoint[]
  average: number
  format: (n: number) => string
  axisFormat: (n: number) => string
}
const HEIGHT = 240
const TOP = 22
const BOTTOM = 26

/** What one unit cost on each purchase, spaced by real dates. The nearest purchase to the pointer is read out. */
export function PriceChart({ title, points, average, format, axisFormat }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)
  const prices = points.map((p) => p.baseUnitPrice)
  const [low, high] = [Math.min(...prices), Math.max(...prices)]
  // Prices rarely come near zero, so the axis starts just under the lowest one and every tick is labelled.
  const ticks = niceTicks(high + (high - low) * 0.05, 4, Math.max(0, low - (high - low) * 0.15))
  const [bottom, top] = [ticks[0], ticks[ticks.length - 1]]
  const left = Math.max(...ticks.map((t) => axisFormat(t).length)) * 6.6 + 12
  const right = 12
  const plot = HEIGHT - TOP - BOTTOM
  const times = points.map((p) => Date.parse(p.purchasedOn))
  const [start, end] = [times[0], times[times.length - 1]]
  const span = Math.max(1, end - start)
  const x = (i: number) => (start === end ? left + ((width - left - right) * (i + 1)) / (points.length + 1) : left + 6 + ((times[i] - start) / span) * (width - left - right - 6))
  const y = (v: number) => TOP + plot - ((v - bottom) / (top - bottom)) * plot
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.baseUnitPrice)}`).join("")
  const last = points.length - 1
  const shown = active !== null ? points[active] : null

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const at = e.clientX - e.currentTarget.getBoundingClientRect().left
    setActive(points.reduce((best, _, i) => (Math.abs(x(i) - at) < Math.abs(x(best) - at) ? i : best), 0))
  }
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (!step) return
    e.preventDefault()
    setActive((a) => Math.min(last, Math.max(0, (a ?? last) + step)))
  }

  return (
    <figure className="min-w-0">
      {/* Arrow keys read the points out, as the pointer does. */}
      {/* eslint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex */}
      <div
        ref={ref}
        className="relative rounded-xl"
        style={{ height: HEIGHT }}
        tabIndex={0}
        role="group"
        aria-label={`${title}. Use the arrow keys to read each price.`}
        onKeyDown={onKey}
        onFocus={() => setActive((a) => a ?? last)}
        onBlur={() => setActive(null)}
      >
        {width > 0 && (
          <svg width={width} height={HEIGHT} aria-hidden onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setActive(null)} className="touch-pan-y">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={left} x2={width} y1={y(t)} y2={y(t)} className="stroke-chart-grid" />
                <text x={left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-fg-subtle text-[11px] tabular-nums">
                  {axisFormat(t)}
                </text>
              </g>
            ))}
            <text x={left} y={HEIGHT - 7} className="fill-fg-muted text-[11px]">
              {formatDay(points[0].purchasedOn, "d MMM yy")}
            </text>
            {start !== end && (
              <text x={width} y={HEIGHT - 7} textAnchor="end" className="fill-fg-muted text-[11px]">
                {formatDay(points[last].purchasedOn, "d MMM yy")}
              </text>
            )}
            <line x1={left} x2={width} y1={y(average)} y2={y(average)} className="stroke-fg-muted" strokeWidth={1.5} strokeDasharray="6 4" />
            {active !== null && <line x1={x(active)} x2={x(active)} y1={TOP} y2={TOP + plot} className="stroke-line-strong" />}
            <path d={line} fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className="stroke-chart-1" />
            {points.map((p, i) => (
              <circle key={p.id} cx={x(i)} cy={y(p.baseUnitPrice)} r={i === active ? 6 : 4.5} strokeWidth={2} className="fill-chart-1 stroke-surface" />
            ))}
          </svg>
        )}
        {shown && (
          <ChartTooltip x={x(active!)} y={y(shown.baseUnitPrice)} width={width} value={format(shown.baseUnitPrice)}>
            {shown.marketName}
            <span className="block">{formatDay(shown.purchasedOn)}</span>
          </ChartTooltip>
        )}
        <span aria-live="polite" className="sr-only">
          {shown && `${formatDay(shown.purchasedOn)}, ${format(shown.baseUnitPrice)} at ${shown.marketName}`}
        </span>
      </div>
      <p className="mt-1 flex items-center gap-2 text-xs text-fg-muted">
        <svg width="22" height="4" aria-hidden>
          <line x1="0" x2="22" y1="2" y2="2" className="stroke-fg-muted" strokeWidth={1.5} strokeDasharray="6 4" />
        </svg>
        Average {format(average)}
      </p>
      <ChartTable
        caption={title}
        headings={["Date and market", "Bought", "Paid", "Per unit"]}
        rows={[...points].reverse().map((p) => ({ key: p.id, cells: [`${formatDay(p.purchasedOn)}, ${p.marketName}`, formatQuantity(p.quantity, p.unit), format(p.totalPrice), format(p.baseUnitPrice)] }))}
      />
    </figure>
  )
}
