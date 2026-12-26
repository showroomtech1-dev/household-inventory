import { Bell, ChartColumn, House, Package, ReceiptText, Settings, ShoppingBasket, Store, Tag, UtensilsCrossed, type LucideIcon } from "lucide-react"

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}
export const NAV = {
  home: { to: "/", label: "Home", icon: House },
  meals: { to: "/meals", label: "Meals", icon: UtensilsCrossed },
  lists: { to: "/lists", label: "Shopping lists", icon: ShoppingBasket },
  stock: { to: "/inventory", label: "Household stock", icon: Package },
  markets: { to: "/markets", label: "Markets", icon: Store },
  prices: { to: "/prices", label: "Price tracker", icon: Tag },
  history: { to: "/history", label: "Shopping history", icon: ReceiptText },
  reports: { to: "/reports", label: "Reports", icon: ChartColumn },
  notifications: { to: "/notifications", label: "Notifications", icon: Bell },
  settings: { to: "/settings", label: "Settings", icon: Settings },
} satisfies Record<string, NavItem>

export const SIDEBAR: NavItem[][] = [
  [NAV.home, NAV.lists, NAV.stock, NAV.meals],
  [NAV.history, NAV.prices, NAV.markets, NAV.reports],
]
export const TABS: NavItem[] = [NAV.home, { ...NAV.lists, label: "Lists" }, { ...NAV.stock, label: "Stock" }, NAV.meals]
export const MORE: NavItem[] = [NAV.history, NAV.prices, NAV.markets, NAV.reports, NAV.notifications, NAV.settings]

export const isActive = (to: string, pathname: string) => (to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`))
