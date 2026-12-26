import { ChevronDown, Sparkles } from "lucide-react"
import { useId, useState, type ReactNode } from "react"
import { cn } from "../../utils/cn"

interface Props {
  title: string
  hint: string
  children: ReactNode
  className?: string
  "data-cy": string
}
/** Closed to start with: typing it in is still the main way, and the AI is there for anyone who wants it. */
export function AiPanel({ title, hint, children, className, ...rest }: Props) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [opened, setOpened] = useState(false)
  const toggle = () => {
    setOpen(!open)
    setOpened(true)
  }
  return (
    <div className={cn("rounded-2xl border border-line bg-surface shadow-card", className)} data-cy={rest["data-cy"]}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={toggle} className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left" data-cy={`${rest["data-cy"]}-toggle`}>
        <Sparkles className="size-5 shrink-0 text-link" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-fg">{title}</span>
          <span className="block text-xs text-fg-muted">{hint}</span>
        </span>
        <ChevronDown className={cn("size-5 shrink-0 text-fg-subtle transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {/* Kept while closed, so what was typed is still there on reopening. */}
      <div id={id} hidden={!open} className="space-y-4 border-t border-line px-4 pt-4 pb-4">
        {opened && children}
      </div>
    </div>
  )
}
