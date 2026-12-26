import { Sparkles } from "lucide-react"
import type { AiMarks } from "../../utils/aiDraft"
import { cn } from "../../utils/cn"

/** Says which fields the AI filled, until the person changes them. */
export function AiFieldMark({ mark, value, className }: { mark: AiMarks[string] | undefined; value: string; className?: string }) {
  if (!mark || mark.value !== value) return null
  return (
    <p className={cn("mt-1.5 flex items-center gap-1.5 text-xs font-medium", mark.suggested ? "text-warning" : "text-fg-muted", className)} data-cy="ai-mark">
      <Sparkles className="size-3.5 shrink-0" aria-hidden />
      {mark.suggested ? "AI suggestion. Please check it." : "Filled in by AI"}
    </p>
  )
}
