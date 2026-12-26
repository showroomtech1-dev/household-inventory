import { ArrowDown, Plus } from "lucide-react"
import { useEffect, type ReactNode } from "react"
import { GlassJar } from "../components/landing/GlassJar"
import { MarketPhone } from "../components/landing/MarketPhone"
import { MealSums } from "../components/landing/MealSums"
import { PantryShelf } from "../components/landing/PantryShelf"
import { PublicFooter } from "../components/landing/PublicFooter"
import { PriceStory } from "../components/landing/PriceStory"
import { ButtonLink } from "../components/shared/Button"
import { Logo } from "../components/shared/Jar"
import { useWakeApi } from "../hooks/useWakeApi"
import { cn } from "../utils/cn"

const MEASURES = ["derica", "mudu", "paint", "tuber", "bunch", "crate", "sachet", "bulb", "basket"]
const ROLES = [
  { name: "Owner", text: "Invites people, chooses what each one can do, and sees everything." },
  { name: "Manager", text: "Plans meals, runs the lists and the stock, and records each trip." },
  { name: "Helper", text: "Shops from the list and marks what's finished. Spending reports and price history stay private." },
]
const QUESTIONS = [
  { q: "Is it really free?", a: "Yes, HomeStock is free for now. Signing up takes your name, email and a password, or your Google account. It doesn't ask for a card." },
  { q: "Do I have to list everything in my kitchen first?", a: "No. Start with one shopping list, one meal or your last trip to the market. You can also look round a sample household before adding anything of your own." },
  { q: "Do I need to download an app?", a: "No. It opens in your phone's browser. If you want it beside your other apps, add it to your home screen from the browser's menu." },
  {
    q: "What happens when there's no signal in the market?",
    a: "Open your list in Market Mode before you lose signal. After that, whatever you tick and price stays on your phone and is sent when the signal returns. The rest of the app needs a connection.",
  },
  {
    q: "Can it fill things in for me?",
    a: "There are AI helpers that read a receipt photo, split a pasted list into items, or fill in a meal from a sentence. They need an API key of your own or tokens from HomeStock. Everything else works without them.",
  },
  { q: "Does it only work in naira?", a: "No. Naira is the default, and you can switch your household to cedis, shillings, rand, pounds, dollars and others in Settings." },
]

const wrap = "mx-auto w-full max-w-6xl px-5 sm:px-8"
const heading = "font-display text-3xl leading-[1.1] font-semibold sm:text-5xl"

function SignUpLink({ className }: { className?: string }) {
  return (
    <ButtonLink to="/sign-up" variant="accent" size="lg" className={cn("focus-visible:outline-on-deep", className)} data-cy="landing-sign-up">
      Create your household free
    </ButtonLink>
  )
}

function Lead({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("max-w-xl", className)}>
      <h2 className={heading}>{title}</h2>
      <p className="mt-4 text-lg leading-relaxed text-fg-muted">{children}</p>
    </div>
  )
}

/** What a visitor who isn't signed in sees at the front door. Every example on it is something the app does. */
export default function LandingPage() {
  useEffect(() => {
    document.title = "HomeStock: know what's at home before you go to market"
  }, [])
  useWakeApi()
  return (
    <>
      <a href="#main" className="sr-only z-90 rounded-lg bg-surface px-4 py-2 font-semibold text-link focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <div className="safe-top bg-deep text-on-deep">
        <header className={cn(wrap, "flex h-18 items-center gap-2.5")}>
          <Logo />
          <span className="flex-1 font-display text-xl font-semibold">HomeStock</span>
          <ButtonLink to="/sign-in" variant="ghost" className="-mr-4 text-on-deep hover:bg-deep-raised hover:text-on-deep focus-visible:outline-accent" data-cy="landing-sign-in">
            Sign in
          </ButtonLink>
        </header>
        <div className={cn(wrap, "grid gap-12 pt-8 pb-14 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-16 lg:pt-10 lg:pb-20")}>
          <div>
            <h1 className="font-display text-[2.75rem] leading-[1.02] font-semibold sm:text-6xl xl:text-7xl">Stop buying rice you already have</h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-on-deep-muted sm:text-xl sm:leading-relaxed">HomeStock keeps track of what's at home, turns your meals into a market list, and remembers what you paid last time.</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <SignUpLink />
              <a href="#main" className="inline-flex h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline focus-visible:outline-accent" data-cy="landing-how">
                See how it works
                <ArrowDown className="size-4" aria-hidden />
              </a>
            </div>
            <p className="mt-4 text-sm text-on-deep-muted">Free for now. No card, nothing to install.</p>
          </div>
          <PantryShelf />
        </div>
      </div>

      <main id="main" tabIndex={-1} className="outline-none">
        <section className={cn(wrap, "grid gap-x-14 gap-y-9 py-18 sm:py-24 lg:grid-cols-[1fr_1.25fr]")}>
          <Lead title="Pick the meals. It does the subtraction.">Choose from nine ready-made Nigerian meals or save your own. HomeStock adds up what they share, takes away what's already at home, and puts the difference on your list.</Lead>
          <MealSums />
        </section>

        <section className="overflow-hidden bg-accent py-12 text-on-accent sm:py-16">
          <div className={wrap}>
            <h2 className="text-lg font-semibold">Write it the way your seller measures it</h2>
            <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1 font-display text-4xl leading-tight font-semibold sm:gap-x-9 sm:text-6xl">
              {MEASURES.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </p>
            <p className="mt-5 max-w-xl">One seller's derica isn't another's, so HomeStock never pretends to convert it. Kilos and litres still add up as they should.</p>
          </div>
        </section>

        <section className={cn(wrap, "grid items-center gap-x-14 gap-y-12 py-18 sm:py-24 lg:grid-cols-2")}>
          <div>
            <Lead title="Made for the middle of the market">Market Mode turns your list into big buttons for one thumb, and keeps going when the network doesn't.</Lead>
            <ul className="mt-8 max-w-xl divide-y divide-line border-y border-line">
              <li className="py-4">
                <strong className="font-semibold">Bargain with a number.</strong> <span className="text-fg-muted">What you paid last time sits under each item.</span>
              </li>
              <li className="py-4">
                <strong className="font-semibold">Watch the total.</strong> <span className="text-fg-muted">It adds up as you enter prices, before the money finishes.</span>
              </li>
              <li className="py-4">
                <strong className="font-semibold">Confirm what got home.</strong> <span className="text-fg-muted">Your stock goes up only when you say it arrived.</span>
              </li>
            </ul>
          </div>
          <MarketPhone />
        </section>

        <section className="border-y border-line bg-subtle py-18 sm:py-24">
          <div className={wrap}>
            <Lead title="See who sold it cheaper" className="mb-10">
              Every price you record builds a history for that item. Check which market was kinder before you pay for transport.
            </Lead>
            <PriceStory />
          </div>
        </section>

        <section className={cn(wrap, "py-18 sm:py-24")}>
          <Lead title="Send someone else, without the phone calls">Invite your household by email. Everyone works from the same list and the same shelf, and you decide how much each person can see.</Lead>
          <dl className="mt-10 grid gap-x-10 sm:grid-cols-3">
            {ROLES.map((r) => (
              <div key={r.name} className="border-t border-line-strong py-5">
                <dt className="font-display text-xl font-semibold">{r.name}</dt>
                <dd className="mt-1.5 text-fg-muted">{r.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={cn(wrap, "grid gap-x-14 gap-y-8 pb-18 sm:pb-24 lg:grid-cols-[1fr_1.6fr]")}>
          <h2 className={heading}>Before you sign up</h2>
          <div className="divide-y divide-line border-y border-line">
            {QUESTIONS.map(({ q, a }) => (
              <details key={q} className="group">
                <summary className="flex min-h-15 list-none items-center justify-between gap-4 py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                  {q}
                  <Plus className="size-5 shrink-0 text-fg-muted transition-transform group-open:rotate-45" aria-hidden />
                </summary>
                <p className="max-w-2xl pr-9 pb-5 leading-relaxed text-fg-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <div className="bg-deep text-on-deep">
        <section className={cn(wrap, "grid sm:grid-cols-[1.4fr_1fr] sm:items-end sm:gap-10")}>
          <div className="py-18 sm:py-24">
            <h2 className="font-display text-4xl leading-[1.05] font-semibold sm:text-6xl">Start with the rice</h2>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-on-deep-muted">Add one thing from your kitchen today. The rest fills in as you shop, and it's free for now.</p>
            <SignUpLink className="mt-8" />
          </div>
          <div className="mx-auto w-full max-w-80 max-sm:hidden">
            <GlassJar fill="#fbeed6" w={92} h={122} level={0.88} />
          </div>
        </section>
        <PublicFooter />
      </div>
    </>
  )
}
