import { Download, FlaskConical, LogOut } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "../../contexts/AuthContext"
import { useTheme, type Theme } from "../../contexts/ThemeContext"
import { useSample } from "../../hooks/useAccount"
import { useInstallApp } from "../../hooks/useInstallApp"
import { promptInstall } from "../../lib/pwa"
import { Button } from "../shared/Button"
import { Card } from "../shared/Display"
import { Section } from "../shared/Layout"
import { ConfirmDialog } from "../shared/Modal"
import { SegmentedControl } from "../shared/Navigation"

const THEMES: { value: Theme; label: string }[] = [
  { value: "system", label: "Device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
]

function SampleData() {
  const { me } = useAuth()
  const { enter, exit, remove } = useSample()
  const [deleting, setDeleting] = useState(false)
  return (
    <Card>
      <p className="text-sm text-fg-muted">A made-up household with a few months of shopping, to see how everything looks once it's in use. It is kept apart from yours, and a banner stays on screen while you're in it.</p>
      <div className="mt-4 flex flex-wrap gap-2.5">
        {me!.viewingSample ? (
          <Button loading={exit.loading} onClick={() => exit.run()} data-cy="settings-sample-exit">
            Go back to my household
          </Button>
        ) : (
          <Button variant="secondary" loading={enter.loading} onClick={() => enter.run()} icon={<FlaskConical className="size-4.5" aria-hidden />} data-cy="settings-sample-enter">
            {enter.loading ? "Preparing sample data…" : "Look at sample data"}
          </Button>
        )}
        {me!.hasSample && (
          <Button variant="ghost" onClick={() => setDeleting(true)} data-cy="settings-sample-delete">
            Delete sample data
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={deleting}
        title="Delete the sample data?"
        message="Only the made-up household goes. Your own records aren't touched."
        confirmLabel="Delete sample data"
        destructive
        loading={remove.loading}
        onCancel={() => setDeleting(false)}
        onConfirm={() => remove.run(undefined, { onSuccess: () => setDeleting(false) })}
      />
    </Card>
  )
}

export function AppSettings() {
  const { signOut } = useAuth()
  const { theme, setTheme } = useTheme()
  const install = useInstallApp()
  return (
    <div className="space-y-8">
      <Section title="Appearance">
        <Card>
          <SegmentedControl label="Appearance" value={theme} onChange={setTheme} options={THEMES} className="max-w-sm" data-cy="theme" />
        </Card>
      </Section>
      {install && (
        <Section title="Install">
          <Card>
            <p className="text-sm text-fg-muted">
              {install === "ios" ? "In Safari, tap Share, then “Add to Home Screen”. HomeStock opens like any other app after that." : "Put HomeStock on your home screen and open it like any other app."}
            </p>
            {install === "prompt" && (
              <Button className="mt-4" onClick={() => void promptInstall()} icon={<Download className="size-4.5" aria-hidden />} data-cy="settings-install">
                Install HomeStock
              </Button>
            )}
          </Card>
        </Section>
      )}
      <Section title="Sample data">
        <SampleData />
      </Section>
      <Button variant="secondary" onClick={() => void signOut()} icon={<LogOut className="size-4.5" aria-hidden />} data-cy="settings-sign-out">
        Sign out
      </Button>
      <p className="text-sm">
        <Link to="/privacy" className="font-semibold text-link hover:underline" data-cy="settings-privacy">
          What HomeStock keeps about you
        </Link>
      </p>
    </div>
  )
}
