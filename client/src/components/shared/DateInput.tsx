import * as Popover from "@radix-ui/react-popover"
import { CalendarDays } from "lucide-react"
import { useRef, useState, type ComponentProps, type KeyboardEvent } from "react"
import { useAuth } from "../../contexts/AuthContext"
import { todayIn } from "../../utils/formatDate"
import { Calendar } from "./Calendar"

const DEFAULT_TIME = "09:00"
const dayOf = (v: string | number | undefined) => (v ? String(v).slice(0, 10) : undefined)
/** Lands on the chosen day, or today, so the arrow keys work straight away. */
const focusDay = (e: Event) => {
  e.preventDefault()
  ;(e.currentTarget as HTMLElement).querySelector<HTMLElement>('[data-day][tabindex="0"]')?.focus({ preventScroll: true })
}

/**
 * A date that can be typed, or picked from the app's own calendar. The browser's calendar can close as soon as it opens,
 * so its button is hidden. Firefox can't hide it, and keeps its own.
 */
export function DateInput({ clearable, onKeyDown, ...rest }: Omit<ComponentProps<"input">, "className"> & { clearable?: boolean }) {
  const { timeZone } = useAuth()
  const box = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  /** Read when the calendar opens, because a form may keep the value in the input alone. */
  const [value, setValue] = useState("")
  const show = (next: boolean) => {
    if (next) setValue(box.current?.querySelector("input")?.value ?? "")
    setOpen(next)
  }
  const pick = (day: string) => {
    const input = box.current?.querySelector("input")
    const next = day && rest.type === "datetime-local" ? `${day}T${value.slice(11) || DEFAULT_TIME}` : day
    // Written as if it were typed, so the form hears about it however it listens.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, next)
    input?.dispatchEvent(new Event("input", { bubbles: true }))
    setOpen(false)
  }
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    // The keys that open the browser's calendar.
    if (e.key === " " || e.key === "F4" || (e.altKey && e.key === "ArrowDown")) {
      e.preventDefault()
      show(true)
    }
    onKeyDown?.(e)
  }
  return (
    <Popover.Root open={open} onOpenChange={show}>
      <Popover.Anchor asChild>
        <div ref={box} className="relative">
          <input className="control h-11 pr-11 supports-[-moz-appearance:none]:pr-3.5 [&::-webkit-calendar-picker-indicator]:hidden" onKeyDown={keys} {...rest} />
          <Popover.Trigger asChild>
            <button
              type="button"
              disabled={rest.disabled}
              aria-label="Choose from a calendar"
              title="Choose from a calendar"
              className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-fg-muted hover:text-fg supports-[-moz-appearance:none]:hidden"
              data-cy="open-calendar"
            >
              <CalendarDays className="size-4.5" aria-hidden />
            </button>
          </Popover.Trigger>
        </div>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={6} collisionPadding={12} aria-label="Choose a date" onOpenAutoFocus={focusDay} className="z-60 animate-pop-in rounded-2xl border border-line bg-surface p-2.5 shadow-pop outline-none">
          <Calendar key={value} value={value.slice(0, 10)} today={todayIn(timeZone)} min={dayOf(rest.min)} max={dayOf(rest.max)} clearable={clearable} onPick={pick} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
