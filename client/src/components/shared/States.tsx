import { LoaderCircle, RotateCw, WifiOff } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "../../utils/cn"
import { Button } from "./Button"

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-subtle", className)} />
}
export function RowSkeletons({ count = 5 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading" className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-3 p-4">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
        </div>
      ))}
    </div>
  )
}
export function CardSkeletons({ count = 6 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-36 rounded-2xl" />
      ))}
    </div>
  )
}
export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="grid min-h-60 place-items-center text-fg-muted">
      <span className="flex items-center gap-2 text-sm">
        <LoaderCircle className="size-5 animate-spin" aria-hidden />
        {label}
      </span>
    </div>
  )
}

export function EmptyState({ title, message, action, icon, compact }: { title: string; message: ReactNode; action?: ReactNode; icon?: ReactNode; compact?: boolean }) {
  return (
    <div className={cn("flex flex-col items-center rounded-2xl border border-dashed border-line-strong px-6 text-center", compact ? "py-7" : "py-12")} data-cy="empty-state">
      {icon && <div className="mb-3 text-fg-subtle [&_svg]:size-9">{icon}</div>}
      <p className="font-display text-lg font-semibold text-fg">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-fg-muted">{message}</p>
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2.5">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-2xl border border-line bg-surface px-6 py-12 text-center" data-cy="error-state">
      <WifiOff className="mb-3 size-8 text-danger" aria-hidden />
      <p className="font-display text-lg font-semibold text-fg">This didn't load</p>
      <p className="mt-1 max-w-sm text-sm text-fg-muted">{message}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-5" onClick={onRetry} icon={<RotateCw className="size-4" aria-hidden />} data-cy="retry">
          Try again
        </Button>
      )}
    </div>
  )
}

interface QueryStateProps {
  loading: boolean
  error: string | null
  onRetry: () => void
  empty?: boolean
  emptyState?: ReactNode
  skeleton?: ReactNode
  /** Fades old results while new ones load. */
  stale?: boolean
  children: ReactNode
}
/** Loading, error, empty, then content, in that order, for every screen that reads data. */
export function QueryState({ loading, error, onRetry, empty, emptyState, skeleton, stale, children }: QueryStateProps) {
  if (loading) return skeleton ?? <RowSkeletons />
  if (error) return <ErrorState message={error} onRetry={onRetry} />
  if (empty) return emptyState
  return <div className={cn("transition-opacity", stale && "opacity-60")}>{children}</div>
}
