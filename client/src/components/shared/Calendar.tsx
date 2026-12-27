import { ChevronLeft, ChevronRight } from "lucide-react"
import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import type { ISODay } from "../../types/api.types"
import { cn } from "../../utils/cn"
import { formatDay, shiftDays } from "../../utils/formatDate"
import { Button, IconButton } from "./Button"

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

/** Same day in another month, or that month's last day when it is shorter. */
function shiftMonths(day: ISODay, months: number): ISODay {
  const [year, month, date] = day.split("-").map(Number)
  const last = new Date(Date.UTC(year, month + months, 0))
  last.setUTCDate(Math.min(date, last.getUTCDate()))
  return last.toISOString().slice(0, 10)
}
/** Every day of the month, after enough gaps for it to start under the right weekday. */
function monthCells(month: string): (ISODay | null)[] {
  const first = `${month}-01`
  const gaps = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7
  const days = Number(shiftDays(shiftMonths(first, 1), -1).slice(8))
  return [...Array<null>(gaps).fill(null), ...Array.from({ length: days }, (_, i) => shiftDays(first, i))]
}

interface Props {
  /** Empty when nothing is chosen. */
  value: ISODay | ""
  today: ISODay
  min?: ISODay
  max?: ISODay
  clearable?: boolean
  onPick: (day: ISODay | "") => void
}
/** One month at a time. Arrow keys move by day and week, Page Up and Page Down by month. */
export function Calendar({ value, today, min, max, clearable, onPick }: Props) {
  const allowed = (day: ISODay) => (!min || day >= min) && (!max || day <= max)
  const within = (day: ISODay) => (min && day < min ? min : max && day > max ? max : day)
  const [cursor, setCursor] = useState(() => within(value || today))
  const grid = useRef<HTMLDivElement>(null)
  /** Focus follows the keyboard only: pressing "next month" twice must stay on that button. */
  const byKey = useRef(false)
  useEffect(() => {
    if (byKey.current) grid.current?.querySelector<HTMLElement>(`[data-day="${cursor}"]`)?.focus()
    byKey.current = false
  }, [cursor])
  const month = cursor.slice(0, 7)
  const onKeyDown = (e: KeyboardEvent) => {
    const next = e.key in STEPS ? shiftDays(cursor, STEPS[e.key]) : e.key === "PageUp" ? shiftMonths(cursor, -1) : e.key === "PageDown" ? shiftMonths(cursor, 1) : null
    if (!next) return
    e.preventDefault()
    byKey.current = within(next) !== cursor
    setCursor(within(next))
  }
  return (
    <div className="w-70" data-cy="calendar">
      <div className="mb-1 flex items-center justify-between">
        <IconButton label="Previous month" disabled={Boolean(min && min.slice(0, 7) >= month)} onClick={() => setCursor(within(shiftMonths(cursor, -1)))} data-cy="calendar-previous">
          <ChevronLeft className="size-5" aria-hidden />
        </IconButton>
        <p className="font-display font-semibold text-fg" aria-live="polite" data-cy="calendar-month">
          {formatDay(cursor, "MMMM yyyy")}
        </p>
        <IconButton label="Next month" disabled={Boolean(max && max.slice(0, 7) <= month)} onClick={() => setCursor(within(shiftMonths(cursor, 1)))} data-cy="calendar-next">
          <ChevronRight className="size-5" aria-hidden />
        </IconButton>
      </div>
      <div className="grid grid-cols-7 text-center text-xs font-medium text-fg-muted" aria-hidden>
        {WEEKDAYS.map((d) => (
          <span key={d} className="py-1.5">
            {d}
          </span>
        ))}
      </div>
      <div ref={grid} role="group" aria-label="Days" className="grid grid-cols-7">
        {monthCells(month).map((day, i) =>
          day ? (
            <button
              key={day}
              type="button"
              data-day={day}
              disabled={!allowed(day)}
              tabIndex={day === cursor ? 0 : -1}
              aria-label={formatDay(day, "EEEE d MMMM yyyy")}
              aria-pressed={day === value}
              aria-current={day === today ? "date" : undefined}
              onClick={() => onPick(day)}
              onKeyDown={onKeyDown}
              className={cn(
                "grid size-10 place-items-center rounded-xl text-sm font-medium tabular-nums transition-colors disabled:text-fg-subtle disabled:opacity-45",
                day === value ? "bg-brand text-on-brand" : "text-fg not-disabled:hover:bg-subtle",
                day === today && day !== value && "font-bold text-link ring-1 ring-line-strong ring-inset",
              )}
            >
              {Number(day.slice(8))}
            </button>
          ) : (
            <span key={i} />
          ),
        )}
      </div>
      <div className="mt-1.5 flex justify-between border-t border-line pt-1.5">
        <Button variant="ghost" size="sm" disabled={!allowed(today)} onClick={() => onPick(today)} data-cy="calendar-today">
          Today
        </Button>
        {clearable && value && (
          <Button variant="ghost" size="sm" onClick={() => onPick("")} data-cy="calendar-clear">
            Clear
          </Button>
        )}
      </div>
    </div>
  )
}
