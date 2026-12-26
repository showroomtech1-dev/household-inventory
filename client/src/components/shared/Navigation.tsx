import { ChevronLeft, ChevronRight } from "lucide-react"
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react"
import type { PaginationMeta } from "../../types/api.types"
import { cn } from "../../utils/cn"
import { IconButton } from "./Button"

export function Pagination({ meta, total, page, goToPage }: { meta: PaginationMeta | null; total: number; page: number; goToPage: (p: number) => void }) {
  if (!meta || (page === 1 && !meta.hasNext)) return null
  const pages = Math.max(page, Math.ceil(total / meta.limit))
  const go = (next: number) => {
    goToPage(next)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }
  return (
    <nav aria-label="Pages" className="mt-5 flex items-center justify-center gap-3">
      <IconButton label="Previous page" disabled={page <= 1} onClick={() => go(page - 1)} data-cy="page-prev">
        <ChevronLeft className="size-5" aria-hidden />
      </IconButton>
      <span className="text-sm text-fg-muted">
        Page {page} of {pages}
      </span>
      <IconButton label="Next page" disabled={!meta.hasNext} onClick={() => go(page + 1)} data-cy="page-next">
        <ChevronRight className="size-5" aria-hidden />
      </IconButton>
    </nav>
  )
}

export interface Choice<K extends string> {
  value: K
  label: string
  count?: number
  icon?: ReactNode
}
interface ChoiceProps<K extends string> {
  label: string
  value: K
  options: Choice<K>[]
  onChange: (value: K) => void
  className?: string
  "data-cy"?: string
}
function arrowKeys<K extends string>(e: KeyboardEvent<HTMLDivElement>, { value, options, onChange }: ChoiceProps<K>) {
  const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
  if (!step) return
  e.preventDefault()
  const index = (options.findIndex((o) => o.value === value) + step + options.length) % options.length
  onChange(options[index].value)
  e.currentTarget.querySelectorAll<HTMLElement>("[role=radio],[role=tab]")[index]?.focus()
}

/** Pick one of a few filters. Scrolls sideways on phones. */
export function FilterChips<K extends string>(props: ChoiceProps<K>) {
  const { label, value, options, onChange, className } = props
  const strip = useRef<HTMLDivElement>(null)
  // On a phone the chosen chip may start off the edge of the strip.
  useEffect(() => {
    const [box, chip] = [strip.current, strip.current?.querySelector<HTMLElement>("[aria-checked=true]")]
    if (box && chip) box.scrollTo({ left: chip.offsetLeft - (box.clientWidth - chip.offsetWidth) / 2 })
  }, [value])
  return (
    <div ref={strip} role="radiogroup" aria-label={label} tabIndex={-1} onKeyDown={(e) => arrowKeys(e, props)} className={cn("no-scrollbar relative -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 sm:mx-0 sm:flex-wrap sm:px-0.5", className)}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors",
              active ? "border-brand bg-brand text-on-brand" : "border-line-strong bg-surface text-fg-muted hover:text-fg",
            )}
            data-cy={`${props["data-cy"] ?? "filter"}-${o.value}`}
          >
            {o.icon}
            {o.label}
            {o.count !== undefined && <span className={active ? "opacity-85" : "text-fg-subtle"}>{o.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

export function Tabs<K extends string>(props: ChoiceProps<K>) {
  const { label, value, options, onChange, className } = props
  return (
    <div role="tablist" aria-label={label} tabIndex={-1} onKeyDown={(e) => arrowKeys(e, props)} className={cn("no-scrollbar -mx-4 mb-5 flex gap-5 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0", className)}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn("-mb-px flex h-11 shrink-0 items-center gap-2 border-b-2 text-sm font-semibold transition-colors", active ? "border-brand text-fg" : "border-transparent text-fg-muted hover:text-fg")}
            data-cy={`${props["data-cy"] ?? "tab"}-${o.value}`}
          >
            {o.icon}
            {o.label}
            {o.count !== undefined && <span className="rounded-full bg-subtle px-2 py-0.5 text-xs text-fg-muted">{o.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

/** Two or three choices that belong together, such as add or use. */
export function SegmentedControl<K extends string>(props: ChoiceProps<K>) {
  const { label, value, options, onChange, className } = props
  return (
    <div role="radiogroup" aria-label={label} tabIndex={-1} onKeyDown={(e) => arrowKeys(e, props)} className={cn("flex rounded-xl bg-subtle p-1", className)}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn("flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors", active ? "bg-surface text-fg shadow-card" : "text-fg-muted hover:text-fg")}
            data-cy={`${props["data-cy"] ?? "choice"}-${o.value}`}
          >
            {o.icon}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
