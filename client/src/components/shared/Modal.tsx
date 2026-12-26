import * as Dialog from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import { useState, type FormEvent, type ReactNode } from "react"
import { cn } from "../../utils/cn"
import { Button, IconButton } from "./Button"
import { Input } from "./Field"

interface ModalProps {
  open: boolean
  title: string
  description?: ReactNode
  onClose: () => void
  children?: ReactNode
  /** Stays in view while the body scrolls. */
  footer?: ReactNode
  size?: "sm" | "md" | "lg"
  "data-cy"?: string
}
const WIDTHS = { sm: "sm:max-w-sm", md: "sm:max-w-lg", lg: "sm:max-w-2xl" }

/** The one dialog: a bottom sheet within thumb reach on phones, centred on larger screens. */
export function Modal({ open, title, description, onClose, children, footer, size = "md", ...rest }: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 animate-fade-in bg-deep/45 dark:bg-black/60" />
        <Dialog.Content
          {...rest}
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] animate-sheet-up flex-col rounded-t-3xl bg-surface shadow-modal outline-none sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-h-[86dvh] sm:w-[calc(100%-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:animate-fade-in sm:rounded-3xl",
            WIDTHS[size],
          )}
        >
          <div className="flex items-start gap-3 px-5 pt-5 pb-3 sm:px-6 sm:pt-6">
            <div className="min-w-0 flex-1">
              <Dialog.Title className="font-display text-xl font-semibold text-fg">{title}</Dialog.Title>
              {description && <Dialog.Description className="mt-1 text-sm text-fg-muted">{description}</Dialog.Description>}
            </div>
            <Dialog.Close asChild>
              <IconButton label="Close" className="-mt-1.5 -mr-2" data-cy="modal-close">
                <X className="size-5" aria-hidden />
              </IconButton>
            </Dialog.Close>
          </div>
          {children && <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-1.5 sm:px-6", !footer && "pb-6")}>{children}</div>}
          {footer && <div className="mt-3 flex gap-2.5 border-t border-line px-5 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] *:flex-1 sm:justify-end sm:px-6 sm:pb-5 sm:*:flex-none">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

interface ConfirmProps {
  open: boolean
  title: string
  message: ReactNode
  confirmLabel: string
  destructive?: boolean
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
  cancelLabel?: string
}
export function ConfirmDialog({ open, title, message, confirmLabel, destructive, loading, onConfirm, onCancel, cancelLabel = "Cancel" }: ConfirmProps) {
  return (
    <Modal
      open={open}
      title={title}
      description={message}
      onClose={onCancel}
      size="sm"
      data-cy="confirm-dialog"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} data-cy="confirm-cancel">
            {cancelLabel}
          </Button>
          <Button variant={destructive ? "danger" : "primary"} loading={loading} onClick={onConfirm} data-cy="confirm-ok">
            {confirmLabel}
          </Button>
        </>
      }
    />
  )
}

interface PromptProps {
  open: boolean
  title: string
  label: string
  initialValue?: string
  confirmLabel: string
  minLength?: number
  maxLength?: number
  loading?: boolean
  onSubmit: (value: string) => void
  onCancel: () => void
}
function PromptForm({ label, initialValue = "", confirmLabel, minLength = 1, maxLength = 120, loading, onSubmit, onCancel }: Omit<PromptProps, "open" | "title">) {
  const [value, setValue] = useState(initialValue)
  const valid = value.trim().length >= minLength
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (valid) onSubmit(value.trim())
  }
  return (
    <form onSubmit={submit} className="space-y-5 pb-[env(safe-area-inset-bottom)]">
      <Input label={label} value={value} onChange={(e) => setValue(e.target.value)} maxLength={maxLength} data-cy="prompt-input" />
      <div className="flex gap-2.5 *:flex-1 sm:justify-end sm:*:flex-none">
        <Button variant="secondary" onClick={onCancel} data-cy="prompt-cancel">
          Cancel
        </Button>
        <Button type="submit" loading={loading} disabled={!valid} data-cy="prompt-submit">
          {confirmLabel}
        </Button>
      </div>
    </form>
  )
}
export function PromptDialog({ open, title, ...form }: PromptProps) {
  return (
    <Modal open={open} title={title} onClose={form.onCancel} size="sm" data-cy="prompt-dialog">
      <PromptForm {...form} />
    </Modal>
  )
}
