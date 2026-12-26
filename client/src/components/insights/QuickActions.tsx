import { CircleSlash2, ListPlus, PackagePlus, ReceiptText, ShoppingBag, UtensilsCrossed, type LucideIcon } from "lucide-react"
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useCan } from "../../hooks/useCan"
import type { Permission } from "../../types/member.types"
import { cn } from "../../utils/cn"
import { FinishItemDialog } from "../inventory/FinishItemDialog"
import { StockForm } from "../inventory/StockForm"

export function QuickActions({ onCreateList }: { onCreateList: () => void }) {
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<"add" | "finish" | null>(null)
  const can = useCan()
  const all: { needs: Permission; label: string; icon: LucideIcon; run: () => void; cy: string }[] = [
    { needs: "list.manage", label: "Create shopping list", icon: ListPlus, run: onCreateList, cy: "quick-list" },
    { needs: "inventory.manage", label: "Add household item", icon: PackagePlus, run: () => setDialog("add"), cy: "quick-item" },
    { needs: "inventory.flag", label: "Mark item as finished", icon: CircleSlash2, run: () => setDialog("finish"), cy: "quick-finish" },
    { needs: "trip.manage", label: "Record shopping trip", icon: ShoppingBag, run: () => void navigate("/history/new"), cy: "quick-trip" },
    { needs: "meal.manage", label: "Add new meal", icon: UtensilsCrossed, run: () => void navigate("/meals/new"), cy: "quick-meal" },
    { needs: "trip.read", label: "View shopping history", icon: ReceiptText, run: () => void navigate("/history"), cy: "quick-history" },
  ]
  const actions = all.filter((a) => can(a.needs))
  return (
    <section aria-label="Quick actions">
      <ul className={cn("grid gap-2.5", actions.length > 2 ? "grid-cols-3 md:grid-cols-6" : "sm:max-w-xs")}>
        {actions.map((a) => (
          <li key={a.cy}>
            <button
              type="button"
              onClick={a.run}
              className="flex h-full min-h-24 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-surface p-2.5 text-center text-xs leading-tight font-semibold text-fg shadow-card transition-colors hover:border-line-strong hover:bg-subtle"
              data-cy={a.cy}
            >
              <a.icon className="size-6 text-link" aria-hidden />
              {a.label}
            </button>
          </li>
        ))}
      </ul>
      <StockForm open={dialog === "add"} onClose={() => setDialog(null)} />
      <FinishItemDialog open={dialog === "finish"} onClose={() => setDialog(null)} />
    </section>
  )
}
