import { Bell, Ellipsis, FlaskConical, LogOut, Settings } from "lucide-react"
import { useState, type ReactNode } from "react"
import { Link, Outlet, ScrollRestoration, useLocation, useNavigate } from "react-router-dom"
import { useAuth } from "../../contexts/AuthContext"
import { useSample } from "../../hooks/useAccount"
import { useCan } from "../../hooks/useCan"
import { useUnreadCount } from "../../hooks/useNotifications"
import { cn } from "../../utils/cn"
import { ROLE_LABELS } from "../../utils/roles"
import { AiTokenIndicator } from "../ai/AiTokenIndicator"
import { Button } from "../shared/Button"
import { Avatar } from "../shared/Display"
import { Logo } from "../shared/Jar"
import { Menu } from "../shared/Menu"
import { HouseholdSwitcher, useHasSeveralHomes } from "./HouseholdSwitcher"
import { MoreSheet } from "./MoreSheet"
import { allowed, isActive, MORE, NAV, SIDEBAR, TABS, type NavItem } from "./navigation"

function UnreadDot({ count, className }: { count: number; className?: string }) {
  if (!count) return null
  return (
    <span className={cn("grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[0.7rem] font-bold text-on-accent", className)}>
      {count > 99 ? "99+" : count}
      <span className="sr-only"> unread</span>
    </span>
  )
}

function SideLink({ item, active, badge }: { item: NavItem; active: boolean; badge?: number }) {
  return (
    <Link
      to={item.to}
      aria-current={active ? "page" : undefined}
      className={cn("flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors", active ? "bg-deep-raised text-on-deep" : "text-on-deep-muted hover:bg-deep-raised/60 hover:text-on-deep")}
      data-cy={`nav-${item.to.slice(1) || "home"}`}
    >
      <item.icon className={cn("size-5", active && "text-accent")} aria-hidden />
      <span className="flex-1">{item.label}</span>
      {badge !== undefined && <UnreadDot count={badge} />}
    </Link>
  )
}

function Sidebar({ pathname, unread }: { pathname: string; unread: number }) {
  const { me, signOut } = useAuth()
  const can = useCan()
  const severalHomes = useHasSeveralHomes()
  const groups = SIDEBAR.map((g) => allowed(g, can)).filter((g) => g.length)
  return (
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-deep px-3 py-5 text-on-deep lg:flex">
      <Link to="/" className="mb-6 flex items-center gap-2.5 px-2" aria-label="HomeStock home">
        <Logo />
        <span className="font-display text-xl font-semibold">HomeStock</span>
      </Link>
      {severalHomes && <HouseholdSwitcher className="mb-4 w-full bg-deep-raised text-on-deep" />}
      <nav aria-label="Main" className="no-scrollbar flex-1 space-y-5 overflow-y-auto">
        {groups.map((group) => (
          <div key={group[0].to} className="space-y-1">
            {group.map((item) => (
              <SideLink key={item.to} item={item} active={isActive(item.to, pathname)} />
            ))}
          </div>
        ))}
      </nav>
      <div className="space-y-1 border-t border-on-deep/12 pt-3">
        <AiTokenIndicator onDeep className="mx-3 mb-2" />
        <SideLink item={NAV.notifications} active={isActive("/notifications", pathname)} badge={unread} />
        <SideLink item={NAV.settings} active={isActive("/settings", pathname)} />
        <div className="flex items-center gap-2.5 px-2 pt-3">
          <Avatar name={me!.fullName} url={me!.avatarUrl} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{me!.fullName}</span>
            <span className="block truncate text-xs text-on-deep-muted">
              {me!.household.name}
              {me!.role !== "owner" && `, ${ROLE_LABELS[me!.role]}`}
            </span>
          </span>
          <button type="button" onClick={() => void signOut()} aria-label="Sign out" title="Sign out" className="grid size-9 place-items-center rounded-lg text-on-deep-muted hover:bg-deep-raised hover:text-on-deep" data-cy="sign-out">
            <LogOut className="size-4.5" aria-hidden />
          </button>
        </div>
      </div>
    </aside>
  )
}

/** Always in view while the sample household is open, so nobody mistakes it for their own. */
function SampleBanner() {
  const { exit } = useSample()
  return (
    <div className="flex items-center gap-3 bg-accent px-4 py-2 text-sm text-on-accent sm:px-6 lg:px-8" role="status">
      <FlaskConical className="size-4.5 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1">
        <strong className="font-semibold">Sample data.</strong> <span className="max-sm:hidden">None of these records are yours. </span>Your own are untouched.
      </p>
      <Button size="sm" loading={exit.loading} onClick={() => exit.run()} className="bg-on-accent text-accent hover:bg-on-accent" data-cy="sample-exit">
        Go back
      </Button>
    </div>
  )
}

export function AppShell() {
  const { me, signOut } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const unread = useUnreadCount()
  const severalHomes = useHasSeveralHomes()
  const [moreOpen, setMoreOpen] = useState(false)
  const inMore = MORE.some((m) => isActive(m.to, pathname))
  return (
    <div className="lg:pl-64">
      <a href="#main" className="sr-only z-90 rounded-lg bg-surface px-4 py-2 font-semibold text-link focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <Sidebar pathname={pathname} unread={unread} />
      <div className="sticky top-0 z-30">
        <header className="safe-top border-b border-line bg-surface lg:hidden">
          <div className="flex h-14 items-center gap-2 px-4">
            <Link to="/" className="flex items-center gap-2" aria-label="HomeStock home">
              <Logo className="size-8" />
              {!severalHomes && <span className="font-display text-lg font-semibold">HomeStock</span>}
            </Link>
            <div className="min-w-0 flex-1">{severalHomes && <HouseholdSwitcher className="max-w-full text-fg hover:bg-subtle" />}</div>
            <AiTokenIndicator />
            <Link to="/notifications" className="relative grid size-11 place-items-center rounded-xl text-fg-muted hover:bg-subtle" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} data-cy="topbar-notifications">
              <Bell className="size-5.5" aria-hidden />
              <span aria-hidden>
                <UnreadDot count={unread} className="absolute top-1 right-0.5" />
              </span>
            </Link>
            <Menu
              label="Account"
              trigger={
                <button type="button" aria-label="Account" className="grid size-11 place-items-center rounded-full" data-cy="account-menu">
                  <Avatar name={me!.fullName} url={me!.avatarUrl} className="size-8 text-xs" />
                </button>
              }
              items={[
                { label: "Settings", icon: <Settings aria-hidden />, onSelect: () => void navigate("/settings"), "data-cy": "account-settings" },
                { label: "Sign out", icon: <LogOut aria-hidden />, onSelect: () => void signOut(), "data-cy": "account-sign-out" },
              ]}
            />
          </div>
        </header>
        {me!.viewingSample && <SampleBanner />}
      </div>
      <main id="main" tabIndex={-1} className="min-h-[calc(100dvh-7.5rem)] pb-[calc(4.25rem+env(safe-area-inset-bottom))] outline-none lg:min-h-dvh lg:pb-0">
        <Outlet />
      </main>
      <nav aria-label="Main" className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface lg:hidden">
        <div className="grid h-17 grid-cols-5 px-1">
          {TABS.map((t) => (
            <TabLink key={t.to} item={t} active={isActive(t.to, pathname)} />
          ))}
          <button type="button" onClick={() => setMoreOpen(true)} aria-haspopup="dialog" className={tabClass(inMore)} data-cy="tab-more">
            <TabIcon active={inMore}>
              <Ellipsis className="size-5.5" aria-hidden />
            </TabIcon>
            More
          </button>
        </div>
      </nav>
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} pathname={pathname} unread={unread} />
      {/* Every fresh page load shares the key "default", so one page would open at another's scroll position. */}
      <ScrollRestoration getKey={(l) => (l.key === "default" ? l.pathname : l.key)} />
    </div>
  )
}

const tabClass = (active: boolean) => cn("flex flex-col items-center justify-center gap-0.5 text-[0.7rem] font-semibold", active ? "text-link" : "text-fg-muted")
function TabIcon({ active, children }: { active: boolean; children: ReactNode }) {
  return <span className={cn("grid h-8 w-14 place-items-center rounded-full transition-colors", active && "bg-brand-soft")}>{children}</span>
}
function TabLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link to={item.to} aria-current={active ? "page" : undefined} className={tabClass(active)} data-cy={`tab-${item.to.slice(1) || "home"}`}>
      <TabIcon active={active}>
        <item.icon className="size-5.5" aria-hidden />
      </TabIcon>
      {item.label}
    </Link>
  )
}
