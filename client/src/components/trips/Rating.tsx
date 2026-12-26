import { Meh, ThumbsDown, ThumbsUp } from "lucide-react"
import type { Rating } from "../../types/catalogue.types"
import { cn } from "../../utils/cn"
import { RATING_LABELS } from "../../utils/labels"

const ICONS = { good: ThumbsUp, okay: Meh, bad: ThumbsDown }
const TEXT: Record<Rating, string> = { good: "text-success", okay: "text-warning", bad: "text-danger" }
const CHOSEN: Record<Rating, string> = { good: "border-success bg-success-soft text-success", okay: "border-warning bg-warning-soft text-warning", bad: "border-danger bg-danger-soft text-danger" }

/** How something turned out, with whatever else there is to say about it. */
export function RatingText({ rating, children }: { rating: Rating; children?: string }) {
  const Icon = ICONS[rating]
  return (
    <span className="break-words">
      <Icon className={cn("mr-1 inline size-3.5 align-[-0.15em]", TEXT[rating])} aria-hidden />
      <span className={cn("font-semibold", TEXT[rating])}>{RATING_LABELS[rating]}</span>
      {children}
    </span>
  )
}

interface Props {
  /** What is being rated, for screen readers. */
  name: string
  value: Rating | null
  disabled?: boolean
  /** Null when the chosen one is tapped again. */
  onChange: (rating: Rating | null) => void
}
export function RatingButtons({ name, value, disabled, onChange }: Props) {
  return (
    <div role="group" aria-label={`How was ${name}?`} className="grid grid-cols-3 gap-2">
      {(Object.keys(RATING_LABELS) as Rating[]).map((rating) => {
        const Icon = ICONS[rating]
        const chosen = value === rating
        return (
          <button
            key={rating}
            type="button"
            aria-pressed={chosen}
            disabled={disabled}
            onClick={() => onChange(chosen ? null : rating)}
            className={cn("flex h-11 items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold transition-colors", chosen ? CHOSEN[rating] : "border-line-strong bg-surface text-fg-muted enabled:hover:bg-subtle")}
            data-cy={`rate-${rating}`}
          >
            <Icon className="size-4.5" aria-hidden />
            {RATING_LABELS[rating]}
          </button>
        )
      })}
    </div>
  )
}
