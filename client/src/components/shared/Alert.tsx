import { CircleAlert, Info } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "../../utils/cn"

const TONES = { info: "bg-info-soft text-info", warning: "bg-warning-soft text-warning", danger: "bg-danger-soft text-danger", accent: "bg-accent-soft text-fg" }
export function Alert({ tone = "info", children, action, className }: { tone?: keyof typeof TONES; children: ReactNode; action?: ReactNode; className?: string }) {
  const Icon = tone === "info" || tone === "accent" ? Info : CircleAlert
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl px-4 py-3 text-sm", TONES[tone], className)}>
      <Icon className="size-5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 basis-48">{children}</div>
      {action}
    </div>
  )
}
/** Why a form didn't save, next to its button. */
export function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger" data-cy="form-error">
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      {message}
    </p>
  )
}
