import { ArrowRight, FlaskConical } from "lucide-react"
import { Link } from "react-router-dom"
import { useSample } from "../../hooks/useAccount"
import { Button } from "../shared/Button"

const PATHS = [
  { to: "/inventory", title: "Note what's at home", text: "Add rice, oil, soap and the rest, with how much is left." },
  { to: "/meals", title: "Save the meals you cook", text: "Start from ready-made Nigerian meals and change the quantities." },
  { to: "/history/new", title: "Record your last trip", text: "What you bought and paid starts your price history." },
]
/** The first visit: three places to begin, or a look round with sample records. */
export function WelcomePanel({ onCreateList }: { onCreateList: () => void }) {
  const { enter } = useSample()
  return (
    <div className="min-w-0 rounded-3xl bg-deep p-6 text-on-deep sm:p-8 lg:col-span-3">
      <h2 className="font-display text-3xl leading-tight font-semibold sm:text-4xl">Set up your household</h2>
      <p className="mt-2 max-w-xl text-sm text-on-deep-muted">Start with whichever is easiest. Everything else fills in as you shop.</p>
      <ul className="mt-6 grid gap-3 md:grid-cols-3">
        {PATHS.map((p) => (
          <li key={p.to}>
            <Link to={p.to} className="group flex h-full items-start gap-3 rounded-2xl bg-deep-raised p-4 hover:bg-deep-raised/70">
              <span className="flex-1">
                <span className="block font-semibold">{p.title}</span>
                <span className="mt-1 block text-sm text-on-deep-muted">{p.text}</span>
              </span>
              <ArrowRight className="mt-0.5 size-5 shrink-0 text-accent transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap gap-2.5">
        <Button variant="accent" onClick={onCreateList} data-cy="welcome-create-list">
          Start a shopping list
        </Button>
        <Button className="bg-transparent text-on-deep hover:bg-deep-raised" icon={<FlaskConical className="size-4" aria-hidden />} loading={enter.loading} onClick={() => enter.run()} data-cy="welcome-sample">
          {enter.loading ? "Preparing sample data…" : "Look round with sample data"}
        </Button>
      </div>
    </div>
  )
}
