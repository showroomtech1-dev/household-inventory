import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react"
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react"
import { cn } from "../utils/cn"

export type ToastKind = "success" | "error" | "info"
export interface ToastAction {
  label: string
  /** An in-app path. */
  to: string
}
interface Toast {
  id: number
  message: string
  kind: ToastKind
  action?: ToastAction
}
interface ToastValue {
  notify: (message: string, kind?: ToastKind, action?: ToastAction) => void
}
const ToastContext = createContext<ToastValue | null>(null)
const MAX = 4
const ICONS = { success: CheckCircle2, error: TriangleAlert, info: Info }
const TONES = { success: "text-success", error: "text-danger", info: "text-info" }

/** `navigate` is passed in because toasts sit above the router. */
export function ToastProvider({ children, navigate }: { children: ReactNode; navigate: (to: string) => void }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const next = useRef(1)
  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), [])
  const notify = useCallback<ToastValue["notify"]>(
    (message, kind = "success", action) => {
      const id = next.current++
      setToasts((all) => [...all.filter((t) => t.message !== message), { id, message, kind, action }].slice(-MAX))
      setTimeout(() => dismiss(id), kind === "error" || action ? 7000 : 4000)
    },
    [dismiss],
  )
  const value = useMemo(() => ({ notify }), [notify])

  return (
    <ToastContext value={value}>
      {children}
      <div
        aria-live="polite"
        aria-relevant="additions"
        className="pointer-events-none fixed inset-x-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[80] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-5 sm:top-auto sm:bottom-5 sm:items-end"
      >
        {toasts.map((t) => {
          const Icon = ICONS[t.kind]
          return (
            <div key={t.id} data-cy="toast" data-kind={t.kind} className="pointer-events-auto flex w-full max-w-sm animate-pop-in items-center gap-3 rounded-2xl border border-line bg-surface py-2.5 pr-2 pl-4 text-sm shadow-pop">
              <Icon className={cn("size-5 shrink-0", TONES[t.kind])} aria-hidden />
              <p className="min-w-0 flex-1 text-fg">{t.message}</p>
              {t.action && (
                <button
                  type="button"
                  className="shrink-0 rounded-lg px-2 py-1.5 font-semibold text-link hover:bg-subtle"
                  onClick={() => {
                    dismiss(t.id)
                    navigate(t.action!.to)
                  }}
                  data-cy="toast-action"
                >
                  {t.action.label}
                </button>
              )}
              <button type="button" aria-label="Dismiss" className="grid size-8 shrink-0 place-items-center rounded-lg text-fg-subtle hover:bg-subtle" onClick={() => dismiss(t.id)} data-cy="toast-dismiss">
                <X className="size-4" aria-hidden />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext>
  )
}

export function useToast(): ToastValue {
  const value = useContext(ToastContext)
  if (!value) throw new Error("useToast needs a ToastProvider")
  return value
}
