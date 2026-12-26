import { ChevronLeft } from "lucide-react"
import { useEffect, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { cn } from "../../utils/cn"

/** `narrow` suits forms and single records. */
export function Page({ children, narrow, className }: { children: ReactNode; narrow?: boolean; className?: string }) {
  return <div className={cn("mx-auto w-full px-4 pt-5 pb-10 sm:px-6 sm:pt-8 lg:px-8", narrow ? "max-w-3xl" : "max-w-6xl", className)}>{children}</div>
}

interface HeaderProps {
  title: string
  description?: ReactNode
  actions?: ReactNode
  back?: { to: string; label: string }
}
export function PageHeader({ title, description, actions, back }: HeaderProps) {
  useEffect(() => {
    document.title = `${title} · HomeStock`
  }, [title])
  return (
    <header className="mb-5 sm:mb-7">
      {back && (
        <Link to={back.to} className="-ml-1 mb-2 inline-flex h-9 items-center gap-1 rounded-lg pr-2 text-sm font-medium text-fg-muted hover:text-fg" data-cy="page-back">
          <ChevronLeft className="size-4" aria-hidden />
          {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-[1.7rem] leading-tight font-semibold break-words text-fg sm:text-3xl">{title}</h1>
          {description && <div className="mt-1.5 max-w-2xl text-sm text-fg-muted">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2.5 max-sm:*:flex-1 sm:shrink-0 sm:justify-end">{actions}</div>}
      </div>
    </header>
  )
}

export function Toolbar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center", className)}>{children}</div>
}

interface SectionProps {
  title: string
  description?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}
export function Section({ title, description, action, children, className }: SectionProps) {
  return (
    <section className={cn("min-w-0", className)}>
      <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold text-fg">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-fg-muted">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  )
}

/** A panel of rows with hairlines between them. */
export function RowList({ children, className, ...rest }: { children: ReactNode; className?: string; "aria-label"?: string }) {
  return (
    <ul className={cn("divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card", className)} {...rest}>
      {children}
    </ul>
  )
}

/** Keeps the main action of a long form in reach. */
export function StickyActions({ children }: { children: ReactNode }) {
  return <div className="sticky bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-20 -mx-4 mt-6 flex gap-2.5 border-t border-line bg-canvas/95 px-4 py-3 *:flex-1 sm:mx-0 sm:justify-end sm:px-0 sm:*:flex-none lg:bottom-0">{children}</div>
}
