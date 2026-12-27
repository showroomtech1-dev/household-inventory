import { Check, ChevronDown, Eye, EyeOff, Search, X } from "lucide-react"
import { useId, useState, type ComponentProps, type ReactNode } from "react"
import { cn } from "../../utils/cn"
import { DateInput } from "./DateInput"

interface ShellProps {
  label: string
  hint?: ReactNode
  error?: string
  /** Keep the label for screen readers only. */
  hideLabel?: boolean
  className?: string
}
interface RenderProps {
  id: string
  "aria-describedby"?: string
  "aria-invalid"?: true
}

/** Ties a label, hint and error to one control. */
export function FieldShell({ label, hint, error, hideLabel, className, children }: ShellProps & { children: (props: RenderProps) => ReactNode }) {
  const id = useId()
  const note = error ?? hint
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1.5 block text-sm font-medium text-fg"}>
        {label}
      </label>
      {children({ id, "aria-describedby": note ? `${id}-note` : undefined, "aria-invalid": error ? true : undefined })}
      {note && (
        <p id={`${id}-note`} role={error ? "alert" : undefined} className={cn("mt-1.5 text-xs", error ? "font-medium text-danger" : "text-fg-muted")}>
          {note}
        </p>
      )}
    </div>
  )
}

type Control<T extends "input" | "select" | "textarea"> = Omit<ComponentProps<T>, "className" | "id"> & ShellProps & { "data-cy"?: string }

/** `clearable` lets a date be emptied from its calendar. */
export function Input({ label, hint, error, hideLabel, className, prefix, clearable, ...rest }: Omit<Control<"input">, "prefix"> & { prefix?: string; clearable?: boolean }) {
  const isDate = rest.type === "date" || rest.type === "datetime-local"
  return (
    <FieldShell {...{ label, hint, error, hideLabel, className }}>
      {(field) =>
        prefix ? (
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-base text-fg-subtle sm:text-sm" aria-hidden>
              {prefix}
            </span>
            <input className="control h-11" style={{ paddingLeft: `${1.25 + prefix.length * 0.6}rem` }} {...field} {...rest} />
          </div>
        ) : isDate ? (
          <DateInput clearable={clearable} {...field} {...rest} />
        ) : (
          <input className="control h-11" {...field} {...rest} />
        )
      }
    </FieldShell>
  )
}

export function PasswordInput({ label, hint, error, className, ...rest }: Control<"input">) {
  const [shown, setShown] = useState(false)
  const Icon = shown ? EyeOff : Eye
  return (
    <FieldShell {...{ label, hint, error, className }}>
      {(field) => (
        <div className="relative">
          <input className="control h-11 pr-12" {...field} {...rest} type={shown ? "text" : "password"} />
          <button type="button" onClick={() => setShown((s) => !s)} aria-label={shown ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-fg-subtle hover:text-fg">
            <Icon className="size-4.5" aria-hidden />
          </button>
        </div>
      )}
    </FieldShell>
  )
}

interface SearchProps {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder?: string
  className?: string
  "data-cy"?: string
}
export function SearchInput({ value, onChange, label, placeholder = label, className, ...rest }: SearchProps) {
  return (
    <div className={cn("relative min-w-0", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-fg-subtle" aria-hidden />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} placeholder={placeholder} className="control h-11 px-10 [&::-webkit-search-cancel-button]:hidden" {...rest} />
      {value && (
        <button type="button" aria-label="Clear search" onClick={() => onChange("")} className="absolute inset-y-0 right-0 grid w-10 place-items-center text-fg-subtle hover:text-fg">
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  )
}

export function Textarea({ label, hint, error, hideLabel, className, rows = 3, ...rest }: Control<"textarea">) {
  return <FieldShell {...{ label, hint, error, hideLabel, className }}>{(field) => <textarea rows={rows} className="control resize-y py-2.5" {...field} {...rest} />}</FieldShell>
}

export interface SelectOption {
  value: string
  label: string
}
export function Select({ label, hint, error, hideLabel, className, options, placeholder, ...rest }: Control<"select"> & { options: SelectOption[]; placeholder?: string }) {
  return (
    <FieldShell {...{ label, hint, error, hideLabel, className }}>
      {(field) => (
        <div className="relative">
          <select className="control h-11 appearance-none truncate pr-9" {...field} {...rest}>
            {placeholder !== undefined && <option value="">{placeholder}</option>}
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-fg-subtle" aria-hidden />
        </div>
      )}
    </FieldShell>
  )
}

export function Checkbox({ label, hint, className, hideLabel, ...rest }: Omit<ComponentProps<"input">, "type" | "className"> & { label: ReactNode; hint?: ReactNode; className?: string; hideLabel?: boolean; "data-cy"?: string }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3 py-1 has-disabled:cursor-not-allowed has-disabled:opacity-60", className)}>
      <span className="relative mt-px grid size-6 shrink-0 place-items-center">
        <input type="checkbox" className="peer size-6 cursor-pointer appearance-none rounded-lg border-2 border-control bg-surface transition-colors checked:border-brand checked:bg-brand disabled:cursor-not-allowed" {...rest} />
        <Check className="pointer-events-none absolute size-4 text-on-brand opacity-0 peer-checked:opacity-100" strokeWidth={3} aria-hidden />
      </span>
      <span className={hideLabel ? "sr-only" : "min-w-0 text-sm"}>
        <span className="font-medium text-fg">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-fg-muted">{hint}</span>}
      </span>
    </label>
  )
}

/** An on/off setting that applies at once. */
export function Switch({ label, checked, onChange, disabled, ...rest }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; "data-cy"?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("relative h-7 w-12 shrink-0 rounded-full before:absolute before:-inset-2 transition-colors disabled:opacity-50", checked ? "bg-brand" : "bg-control")}
      {...rest}
    >
      <span className={cn("absolute top-1 left-1 size-5 rounded-full bg-surface shadow-card transition-transform", checked && "translate-x-5")} aria-hidden />
    </button>
  )
}
