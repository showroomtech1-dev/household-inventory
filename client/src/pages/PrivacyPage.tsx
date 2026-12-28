import { useEffect, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { PublicFooter } from "../components/landing/PublicFooter"
import { Alert } from "../components/shared/Alert"
import { ButtonLink } from "../components/shared/Button"
import { Logo } from "../components/shared/Jar"

/** Change this whenever the page changes. */
const UPDATED = "27 December 2026"
const LOCATION = "Port Harcourt, Rivers State, Nigeria"
const contact = import.meta.env.VITE_CONTACT_EMAIL?.trim()

const SHORT = [
  "We keep what you type in, so your household can use it.",
  "There are no adverts. We count visits to each page, but not who made them.",
  "Only people in your household see your records in the app, and you choose their roles.",
  "There's no button to delete your account yet. You have to write to us.",
]
/** From the entities in server/src/modules. */
const STORED = [
  {
    what: "Your account",
    detail:
      "Your name, email address and time zone. If you set a password, we keep a scrambled version (a hash) that can't be turned back into the password. If you use Google, we keep your Google account ID and the web address of your profile picture.",
  },
  { what: "Your household", detail: "Its name and currency, who belongs to it and each person's role." },
  { what: "What you record", detail: "Items and stock, meals, cooked food, shopping lists, markets, trips, prices, corrections and any notes you write. Many records also note who added them and when." },
  { what: "Photos you add", detail: "Only the ones you attach to something you bought or to a cooking step. They're made smaller on your device first, which also removes the location a phone can hide inside a photo." },
  { what: "Reminders and alerts", detail: "The reminders you set, the alerts we raised, your choices about them, and whether each email was sent." },
  { what: "Invitations", detail: "The email address you invite and the role you picked." },
]
const COMPANIES = [
  { who: "Vercel", why: "serves the website and counts visits to it." },
  { who: "Render", why: "runs the server, in Frankfurt, Germany." },
  { who: "Aiven", why: "hosts the database where your records are kept." },
  { who: "Google", why: "sends our emails, and signs you in if you choose Google. Its sign-in button loads on the sign-in and sign-up pages, so Google can tell those pages were opened." },
]
/** From purgeOld in each repository, and the session settings in render.yaml. */
const KEPT = [
  { what: "Sign-in codes", time: "Deleted after about 2 days" },
  { what: "Signed-in devices", time: "Signed out after 30 days without use, then deleted about a week later" },
  { what: "Invitations", time: "Deleted once answered or cancelled. Unanswered ones stop working after 7 days and are deleted about 30 days after that" },
  { what: "Everything else", time: "Kept until you ask us to delete it" },
]

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 border-t border-line pt-8">
      <h2 className="font-display text-2xl font-semibold sm:text-3xl">{title}</h2>
      {children}
    </section>
  )
}
const Contact = () =>
  contact ? (
    <a href={`mailto:${contact}`} className="font-semibold wrap-anywhere text-link underline underline-offset-4">
      {contact}
    </a>
  ) : (
    <strong className="font-semibold">[contact email needed]</strong>
  )

/** What the app keeps and who handles it. Written from the code, so change it when the code changes. */
export default function PrivacyPage() {
  useEffect(() => {
    document.title = "Privacy · HomeStock"
    void window.scrollTo(0, 0)
  }, [])
  return (
    <>
      <header className="safe-top bg-deep text-on-deep">
        <div className="mx-auto flex h-18 w-full max-w-6xl items-center px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-accent" aria-label="HomeStock home">
            <Logo />
            <span className="font-display text-xl font-semibold">HomeStock</span>
          </Link>
          <span className="flex-1" />
          <ButtonLink to="/" variant="ghost" className="-mr-4 text-on-deep hover:bg-deep-raised hover:text-on-deep focus-visible:outline-accent">
            Home
          </ButtonLink>
        </div>
        <div className="mx-auto w-full max-w-3xl px-5 pt-8 pb-12 sm:px-8 sm:pt-12 sm:pb-16">
          <h1 className="font-display text-4xl leading-[1.05] font-semibold sm:text-6xl">What HomeStock keeps about you</h1>
          <p className="mt-4 text-on-deep-muted">Last updated {UPDATED}</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl space-y-10 px-5 py-12 leading-relaxed sm:px-8 sm:py-16">
        {!contact && <Alert tone="warning">Draft. Set VITE_CONTACT_EMAIL before publishing, so people have somewhere to write.</Alert>}

        <section>
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">The short version</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-lg marker:text-link">
            {SHORT.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>

        <Part title="What we store">
          <dl className="space-y-5">
            {STORED.map((s) => (
              <div key={s.what}>
                <dt className="font-semibold">{s.what}</dt>
                <dd className="mt-1 text-fg-muted">{s.detail}</dd>
              </div>
            ))}
          </dl>
          <p className="text-fg-muted">
            We use this to run the app: to sign you in, show your household its records, work out suggestions and reports, and send the emails you'd expect. Those are sign-in codes, invitations, reminders and stock alerts.
          </p>
        </Part>

        <Part title="Who can see it">
          <p className="text-fg-muted">
            Everyone in your household sees its lists, stock, meals and cooked food, and each other's names and pictures. Owners and managers also see trips, prices and reports. Only owners see other members' email addresses. If you join
            someone else's household, the same applies to you there.
          </p>
          <p className="text-fg-muted">The people who run HomeStock can reach the database in order to keep the service working.</p>
          <p className="text-fg-muted">These companies handle information for us:</p>
          <ul className="list-disc space-y-2 pl-5 text-fg-muted marker:text-link">
            {COMPANIES.map((c) => (
              <li key={c.who}>
                <strong className="font-semibold text-fg">{c.who}</strong> {c.why}
              </li>
            ))}
          </ul>
          <p className="text-fg-muted">This means your information is handled outside Nigeria. These companies may also keep their own technical records of visits, such as your IP address.</p>
        </Part>

        <Part title="How we count visits">
          <p className="text-fg-muted">
            We use Vercel Web Analytics to see which pages get used. For each page you open, signed in or not, it records the kind of page, the time, the site that sent you, your country, region and city, and your type of device, operating
            system and browser.
          </p>
          <p className="text-fg-muted">
            We don't send it your name, your email address or anything your household has recorded. The part of a page's address that points to one list, item or invitation is removed first. It doesn't use third-party cookies. Vercel tells
            visitors apart with a code made from the request your browser sends, and says it discards that after 24 hours.
          </p>
        </Part>

        <Part title="If you use the AI helpers">
          <p className="text-fg-muted">
            They're optional, and nothing goes to an AI company until you use one. When you do, we send what you typed or photographed, the form you're filling in, and the names of items in your household. Reading a receipt also sends the
            names of your markets. Suggesting a measure sends only the item's name.
          </p>
          <p className="text-fg-muted">We don't add your name, your email address, your stock or your saved prices. A receipt may show details of its own, so check the photo first.</p>
          <p className="text-fg-muted">
            It goes to whichever company provides the AI model: Anthropic, OpenAI, Google or an Ollama server. If you add a key of your own, it's the one you chose. We keep a count of what was used, but not what you sent or the receipt
            photo. Your own key is stored encrypted, and erased when you remove it.
          </p>
        </Part>

        <Part title="What stays on your device">
          <p className="text-fg-muted">
            HomeStock doesn't set cookies of its own. Your browser's storage holds what keeps you signed in, your light or dark setting, and anything you ticked in Market Mode that hasn't been sent yet. Signing out clears all of it except
            the light or dark setting. Google may set its own cookies where its sign-in button appears.
          </p>
        </Part>

        <Part title="How long we keep it">
          <dl className="divide-y divide-line border-y border-line">
            {KEPT.map((k) => (
              <div key={k.what} className="grid gap-x-6 gap-y-1 py-3.5 sm:grid-cols-[12rem_1fr]">
                <dt className="font-semibold">{k.what}</dt>
                <dd className="text-fg-muted">{k.time}</dd>
              </div>
            ))}
          </dl>
          <p className="text-fg-muted">
            When you remove a list, meal, cooked food, market, reminder or stock item in the app, it disappears from view, but a hidden copy stays in the database. A photo you remove from an item or a cooking step is deleted.
          </p>
        </Part>

        <Part title="Seeing, correcting or deleting your information">
          <p className="text-fg-muted">You can change your name, time zone and password in Settings, and correct your household's records in the app.</p>
          <p className="text-fg-muted">
            To get a copy of your information, change your email address, or delete your account, write to <Contact />. Use the email address on your account, so we know it's you.
          </p>
          <p className="text-fg-muted">If you're in Nigeria, the Nigeria Data Protection Act gives you rights over your information. If you're not happy with our answer, you can complain to the Nigeria Data Protection Commission.</p>
        </Part>

        <Part title="Where we are">
          <p className="text-fg-muted">HomeStock is run from {LOCATION}.</p>
        </Part>

        <Part title="If this changes">
          <p className="text-fg-muted">We'll update this page and the date at the top.</p>
        </Part>
      </main>

      <div className="bg-deep text-on-deep">
        <PublicFooter />
      </div>
    </>
  )
}
