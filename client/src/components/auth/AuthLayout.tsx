import { useEffect, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { installed } from "../../hooks/useInstallApp"
import { ButtonLink } from "../shared/Button"
import { Logo } from "../shared/Jar"

interface JarSpec {
  x: number
  w: number
  h: number
  /** How full, 0 to 1. */
  level: number
  fill: string
}
const SHELVES: JarSpec[][] = [
  [
    { x: 20, w: 58, h: 82, level: 0.8, fill: "#f2b72e" },
    { x: 92, w: 46, h: 60, level: 0.35, fill: "#e06b4f" },
    { x: 152, w: 66, h: 96, level: 0.9, fill: "#6fbf8f" },
    { x: 232, w: 50, h: 70, level: 0.6, fill: "#f6dcae" },
  ],
  [
    { x: 24, w: 48, h: 66, level: 0.65, fill: "#6fbf8f" },
    { x: 86, w: 70, h: 98, level: 0.12, fill: "#f2b72e" },
    { x: 170, w: 44, h: 58, level: 0.9, fill: "#e08aae" },
    { x: 228, w: 56, h: 84, level: 0.5, fill: "#e06b4f" },
  ],
]
function JarShape({ x, w, h, level, fill, base }: JarSpec & { base: number }) {
  const top = base - h
  const inner = (h - 26) * level
  return (
    <g>
      <rect x={x + 7} y={top} width={w - 14} height={9} rx={3} fill="#fdf4f7" />
      <rect x={x} y={top + 13} width={w} height={h - 13} rx={13} fill="#fdf4f7" fillOpacity={0.12} stroke="#fdf4f7" strokeOpacity={0.75} strokeWidth={2.5} />
      <rect x={x + 6} y={base - 6 - inner} width={w - 12} height={inner} rx={Math.min(8, inner / 2)} fill={fill} />
    </g>
  )
}
/** A pantry shelf: what the app looks after. */
function Shelf() {
  return (
    <svg viewBox="0 0 306 262" className="w-full max-w-md" aria-hidden>
      {SHELVES.map((jars, i) => {
        const base = 116 + i * 134
        return (
          <g key={base}>
            {jars.map((j) => (
              <JarShape key={j.x} {...j} base={base} />
            ))}
            <rect x={0} y={base} width={306} height={7} rx={3.5} fill="#fdf4f7" fillOpacity={0.85} />
          </g>
        )
      })}
    </svg>
  )
}

export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · HomeStock`
  }, [title])
  // Reached from partway down the landing page, it would open scrolled.
  useEffect(() => {
    // Newer browsers return a promise here, which React would take for a clean-up function.
    void window.scrollTo(0, 0)
  }, [])
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[1.05fr_1fr] lg:grid-rows-1">
      <div className="safe-top bg-deep text-on-deep lg:flex lg:flex-col lg:p-12">
        <div className="flex items-center justify-between px-5 py-4 lg:p-0">
          <Link to="/" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-accent" aria-label="HomeStock home" data-cy="auth-logo">
            <Logo />
            <span className="font-display text-xl font-semibold">HomeStock</span>
          </Link>
          {/* Installed, the front door is the sign-in page itself, so there is nothing to go back to. */}
          {!installed() && (
            <ButtonLink to="/" variant="ghost" className="-mr-4 text-on-deep hover:bg-deep-raised hover:text-on-deep focus-visible:outline-accent" data-cy="auth-home">
              Home
            </ButtonLink>
          )}
        </div>
        <div className="hidden flex-1 flex-col justify-center gap-10 lg:flex">
          <Shelf />
          <p className="max-w-md font-display text-3xl leading-tight font-semibold text-balance">Know what's at home before you leave for the market.</p>
        </div>
      </div>
      <main className="flex justify-center px-5 py-8 sm:items-center sm:py-12">
        <div className="w-full max-w-sm">
          <h1 className="font-display text-3xl font-semibold">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-fg-muted">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-7 text-sm text-fg-muted">{footer}</div>}
        </div>
      </main>
    </div>
  )
}
