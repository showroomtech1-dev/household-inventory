import { Download } from "lucide-react"
import { Link } from "react-router-dom"
import { useCan } from "../../hooks/useCan"
import { useInstallApp } from "../../hooks/useInstallApp"
import { promptInstall } from "../../lib/pwa"
import { cn } from "../../utils/cn"
import { Button } from "../shared/Button"
import { Modal } from "../shared/Modal"
import { allowed, isActive, MORE } from "./navigation"

interface Props {
  open: boolean
  onClose: () => void
  pathname: string
  unread: number
}
export function MoreSheet({ open, onClose, pathname, unread }: Props) {
  const install = useInstallApp()
  const can = useCan()
  return (
    <Modal open={open} onClose={onClose} title="More" data-cy="more-sheet">
      <nav aria-label="More" className="grid grid-cols-3 gap-2.5">
        {allowed(MORE, can).map((item) => {
          const active = isActive(item.to, pathname)
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onClose}
              aria-current={active ? "page" : undefined}
              className={cn("relative flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl p-2 text-center text-xs font-semibold", active ? "bg-brand-soft text-link" : "bg-subtle text-fg")}
              data-cy={`more-${item.to.slice(1)}`}
            >
              <item.icon className="size-6" aria-hidden />
              {item.label}
              {item.to === "/notifications" && unread > 0 && <span className="absolute top-2 right-2 rounded-full bg-accent px-1.5 text-[0.7rem] font-bold text-on-accent">{unread}</span>}
            </Link>
          )
        })}
      </nav>
      {install === "prompt" && (
        <Button variant="secondary" className="mt-4 w-full" icon={<Download className="size-4" aria-hidden />} onClick={() => void promptInstall()} data-cy="install-app">
          Install HomeStock on this phone
        </Button>
      )}
      {install === "ios" && <p className="mt-4 rounded-2xl bg-subtle p-3.5 text-sm text-fg-muted">To install on this iPhone or iPad, tap Share in Safari, then “Add to Home Screen”.</p>}
    </Modal>
  )
}
