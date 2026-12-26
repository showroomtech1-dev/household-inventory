import { Link } from "react-router-dom"

const LINKS = [
  { to: "/privacy", label: "Privacy" },
  { to: "/sign-in", label: "Sign in" },
  { to: "/sign-up", label: "Create an account" },
]

/** Closes the pages anyone can read. Sits on the deep background. */
export function PublicFooter() {
  return (
    <footer className="safe-bottom border-t border-on-deep/15">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-6 text-sm text-on-deep-muted sm:px-8">
        <span className="flex-1 whitespace-nowrap">HomeStock, {new Date().getFullYear()}</span>
        {LINKS.map((l) => (
          <Link key={l.to} to={l.to} className="py-2 hover:text-on-deep hover:underline focus-visible:outline-accent">
            {l.label}
          </Link>
        ))}
      </div>
    </footer>
  )
}
