import type { ReportFilters } from "../../types/insight.types"
import { shiftDays, todayIn } from "../../utils/formatDate"
import { Input } from "../shared/Field"
import { FilterChips } from "../shared/Navigation"
import { CategorySelect, MarketSelect } from "../shared/Pickers"

export type Preset = "month" | "last-month" | "3-months" | "6-months" | "year" | "custom"
const PRESETS: { value: Preset; label: string }[] = [
  { value: "month", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "3-months", label: "3 months" },
  { value: "6-months", label: "6 months" },
  { value: "year", label: "This year" },
  { value: "custom", label: "Choose dates" },
]
const monthsBack = (day: string, months: number) => {
  const d = new Date(`${day.slice(0, 7)}-01T00:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() - months)
  return d.toISOString().slice(0, 10)
}
/** Whole months, so a month's total never means half of it. */
export function presetRange(preset: Preset, timeZone: string): { from: string; to: string } {
  const today = todayIn(timeZone)
  if (preset === "last-month") return { from: monthsBack(today, 1), to: shiftDays(monthsBack(today, 0), -1) }
  if (preset === "year") return { from: `${today.slice(0, 4)}-01-01`, to: today }
  return { from: monthsBack(today, preset === "3-months" ? 2 : preset === "6-months" || preset === "custom" ? 5 : 0), to: today }
}

interface Props {
  preset: Preset
  filters: ReportFilters
  onPreset: (p: Preset) => void
  onChange: (f: ReportFilters) => void
}
/** One row above everything it filters. */
export function ReportFilterBar({ preset, filters, onPreset, onChange }: Props) {
  return (
    <div className="mb-6 space-y-3">
      <FilterChips label="Dates" value={preset} onChange={onPreset} options={PRESETS} data-cy="report-range" />
      <div className="grid grid-cols-2 gap-3 lg:flex lg:max-w-3xl *:lg:flex-1">
        {preset === "custom" && (
          <>
            <Input label="From" type="date" value={filters.from} max={filters.to} onChange={(e) => e.target.value && onChange({ ...filters, from: e.target.value })} data-cy="report-from" />
            <Input label="To" type="date" value={filters.to} min={filters.from} onChange={(e) => e.target.value && onChange({ ...filters, to: e.target.value })} data-cy="report-to" />
          </>
        )}
        <MarketSelect label="Market" placeholder="All markets" value={filters.marketId ?? ""} onChange={(id) => onChange({ ...filters, marketId: id || undefined })} data-cy="report-market" />
        <CategorySelect label="Category" placeholder="All categories" value={filters.categoryId ?? ""} onChange={(e) => onChange({ ...filters, categoryId: e.target.value || undefined })} data-cy="report-category" />
      </div>
    </div>
  )
}
