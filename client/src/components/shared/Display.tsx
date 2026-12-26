import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react"
import { memo, type ReactNode } from "react"
import { Link } from "react-router-dom"
import type { StockStatus } from "../../types/catalogue.types"
import type { PriceChange } from "../../types/price.types"
import { cn } from "../../utils/cn"
import { STOCK_LABELS, STOCK_TONES, type Tone } from "../../utils/labels"
import { formatPercent, signedMoney } from "../../utils/money"
import { Jar } from "./Jar"

const TONES: Record<Tone, string> = {
  neutral: "bg-subtle text-fg-muted",
  brand: "bg-brand-soft text-link",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
}
export function Badge({ tone = "neutral", icon, children, className }: { tone?: Tone; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", TONES[tone], className)}>
      {icon}
      {children}
    </span>
  )
}

export const StockBadge = memo(({ status }: { status: StockStatus }) => (
  <Badge tone={STOCK_TONES[status]} icon={<Jar status={status} className="size-3.5 text-current" />}>
    {STOCK_LABELS[status]}
  </Badge>
))
StockBadge.displayName = "StockBadge"

export function Card({ children, className, ...rest }: { children: ReactNode; className?: string; "data-cy"?: string }) {
  return (
    <div className={cn("rounded-2xl border border-line bg-surface p-5 shadow-card", className)} {...rest}>
      {children}
    </div>
  )
}

export function ProgressBar({ value, max, label, className, barClassName }: { value: number; max: number; label: string; className?: string; barClassName?: string }) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className={cn("h-2 overflow-hidden rounded-full bg-brand-soft", className)}>
      <div className={cn("h-full rounded-full bg-brand transition-[width] duration-500 ease-out", barClassName)} style={{ width: `${percent}%` }} />
    </div>
  )
}

/** A price moving up is bad news and down is good, and the arrow and sign say which without the colour. */
export function PriceChangeText({ change, currency, showAmount = true }: { change: PriceChange | null; currency: string; showAmount?: boolean }) {
  if (!change) return <span className="text-xs text-fg-subtle">Only one price so far</span>
  const Icon = change.amount > 0 ? ArrowUpRight : change.amount < 0 ? ArrowDownRight : Minus
  const tone = change.amount > 0 ? "text-danger" : change.amount < 0 ? "text-success" : "text-fg-muted"
  if (change.amount === 0)
    return (
      <span className={cn("inline-flex items-center gap-1 text-xs font-semibold", tone)}>
        <Icon className="size-3.5" aria-hidden /> No change
      </span>
    )
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs font-semibold whitespace-nowrap", tone)}>
      <Icon className="size-3.5" aria-hidden />
      {showAmount && signedMoney(change.amount, currency)}
      {change.percent !== null && (showAmount ? ` (${formatPercent(change.percent)})` : formatPercent(change.percent))}
    </span>
  )
}

export function StatCard({ label, value, detail, to, icon }: { label: string; value: ReactNode; detail?: ReactNode; to?: string; icon?: ReactNode }) {
  const body = (
    <>
      <span className="flex items-center gap-2 text-sm text-fg-muted">
        {icon}
        {label}
      </span>
      <span className="mt-1.5 block font-display text-2xl font-semibold text-fg">{value}</span>
      {detail && <span className="mt-1 block text-xs text-fg-muted">{detail}</span>}
    </>
  )
  const look = "block min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-card"
  return to ? (
    <Link to={to} className={cn(look, "transition-colors hover:border-line-strong hover:bg-subtle")}>
      {body}
    </Link>
  ) : (
    <div className={look}>{body}</div>
  )
}

/** Label and value pairs. */
export function Details({ items, className }: { items: { label: string; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-x-4 gap-y-3.5", className)}>
      {items.map((i) => (
        <div key={i.label} className="min-w-0">
          <dt className="text-xs text-fg-muted">{i.label}</dt>
          <dd className="mt-0.5 text-sm font-semibold break-words text-fg">{i.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Avatar({ name, url, className }: { name: string; url?: string | null; className?: string }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("")
  return url ? (
    <img src={url} alt="" referrerPolicy="no-referrer" className={cn("size-9 shrink-0 rounded-full object-cover", className)} />
  ) : (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-on-accent", className)} aria-hidden>
      {initials}
    </span>
  )
}
