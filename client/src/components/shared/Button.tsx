import { LoaderCircle } from "lucide-react"
import type { ButtonHTMLAttributes, ReactNode, Ref } from "react"
import { Link, type LinkProps } from "react-router-dom"
import { cn } from "../../utils/cn"

type Variant = "primary" | "secondary" | "accent" | "ghost" | "danger" | "link"
type Size = "sm" | "md" | "lg"

const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand text-on-brand hover:bg-brand-hover",
  secondary: "border border-line-strong bg-surface text-fg hover:bg-subtle",
  accent: "bg-accent text-on-accent hover:brightness-95",
  ghost: "text-fg-muted hover:bg-subtle hover:text-fg",
  danger: "bg-danger-solid text-white hover:brightness-110",
  link: "text-link underline-offset-4 hover:underline",
}
const SIZES: Record<Size, string> = { sm: "h-9 gap-1.5 px-3 text-sm", md: "h-11 gap-2 px-4 text-sm", lg: "h-13 gap-2 px-6 text-base" }

const styles = (variant: Variant, size: Size, className?: string) =>
  cn(
    "inline-flex shrink-0 items-center justify-center rounded-xl font-semibold whitespace-nowrap transition-[background-color,filter,transform] active:scale-[0.98] disabled:opacity-55",
    SIZES[size],
    VARIANTS[variant],
    variant === "link" && "h-auto px-0",
    className,
  )

interface Look {
  variant?: Variant
  size?: Size
  icon?: ReactNode
  "data-cy"?: string
}
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & Look & { loading?: boolean; ref?: Ref<HTMLButtonElement> }

export function Button({ variant = "primary", size = "md", loading = false, icon, className, children, disabled, type = "button", ...rest }: ButtonProps) {
  return (
    <button type={type} className={styles(variant, size, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  )
}

export function ButtonLink({ variant = "primary", size = "md", icon, className, children, ...rest }: LinkProps & Look) {
  return (
    <Link className={styles(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  )
}

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  /** What it does, for screen readers and the tooltip. */
  label: string
  ref?: Ref<HTMLButtonElement>
  "data-cy"?: string
}
export function IconButton({ label, className, children, type = "button", ...rest }: IconButtonProps) {
  return (
    <button type={type} aria-label={label} title={label} className={cn("grid size-10 shrink-0 place-items-center rounded-xl text-fg-muted transition-colors hover:bg-subtle hover:text-fg disabled:opacity-50", className)} {...rest}>
      {children}
    </button>
  )
}
