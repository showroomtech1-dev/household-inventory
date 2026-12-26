import { Bell, ChartColumn, House, Package, ReceiptText, Settings, ShoppingBasket, Store, Tag, UtensilsCrossed, type LucideIcon } from "lucide-react"
import type { Permission } from "../../types/member.types"

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  /** Left out for anyone without it. */
  needs?: Permission
}
export const NAV = {
  home: { to: "/", label: "Home", icon: House },
  meals: { to: "/meals", label: "Meals", icon: UtensilsCrossed },
  lists: { to: "/lists", label: "Shopping lists", icon: ShoppingBasket },
  stock: { to: "/inventory", label: "Household stock", icon: Package },
  markets: { to: "/markets", label: "Markets", icon: Store, needs: "market.manage" },
  prices: { to: "/prices", label: "Price tracker", icon: Tag, needs: "price.read" },
  history: { to: "/history", label: "Shopping history", icon: ReceiptText, needs: "trip.read" },
  reports: { to: "/reports", label: "Reports", icon: ChartColumn, needs: "report.read" },
  notifications: { to: "/notifications", label: "Notifications", icon: Bell },
  settings: { to: "/settings", label: "Settings", icon: Settings },
} satisfies Record<string, NavItem>

export const SIDEBAR: NavItem[][] = [
  [NAV.home, NAV.lists, NAV.stock, NAV.meals],
  [NAV.history, NAV.prices, NAV.markets, NAV.reports],
]
export const TABS: NavItem[] = [NAV.home, { ...NAV.lists, label: "Lists" }, { ...NAV.stock, label: "Stock" }, NAV.meals]
export const MORE: NavItem[] = [NAV.history, NAV.prices, NAV.markets, NAV.reports, NAV.notifications, NAV.settings]

export const allowed = (items: NavItem[], can: (p: Permission) => boolean) => items.filter((i) => !i.needs || can(i.needs))
export const isActive = (to: string, pathname: string) => (to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`))
