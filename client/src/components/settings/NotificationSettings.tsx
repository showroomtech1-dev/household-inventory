import { useNotificationPreferences, useSavePreferences } from "../../hooks/useNotifications"
import type { NotificationPreference } from "../../types/notification.types"
import { NOTIFICATION_LABELS } from "../../utils/labels"
import { Section } from "../shared/Layout"
import { Switch } from "../shared/Field"
import { QueryState } from "../shared/States"

export function NotificationSettings() {
  const { data, loading, error, refresh } = useNotificationPreferences()
  const save = useSavePreferences()
  // Show the choice at once while it saves; a failure falls back to what is stored.
  const shown = save.variables ?? data ?? []
  const change = (type: NotificationPreference["type"], next: Partial<NotificationPreference>) => save.run(shown.map((p) => (p.type === type ? { ...p, ...next } : p)))
  return (
    <Section title="What you hear about" description="Each thing is told once, when it happens. Email follows the in-app choice.">
      <QueryState loading={loading} error={error} onRetry={refresh}>
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          <div className="flex items-center gap-4 bg-subtle px-4 py-2 text-xs font-medium text-fg-muted" aria-hidden>
            <span className="flex-1" />
            <span className="w-12 text-center">In app</span>
            <span className="w-12 text-center">Email</span>
          </div>
          {shown.map((p) => {
            const { label, hint } = NOTIFICATION_LABELS[p.type]
            return (
              <div key={p.type} className="flex items-center gap-4 px-4 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{label}</p>
                  <p className="text-xs text-fg-muted">{hint}</p>
                </div>
                <Switch label={`${label} in the app`} checked={p.inApp} disabled={save.loading} onChange={(inApp) => change(p.type, { inApp })} data-cy={`pref-${p.type}-app`} />
                <Switch label={`${label} by email`} checked={p.inApp && p.email} disabled={save.loading || !p.inApp} onChange={(email) => change(p.type, { email })} data-cy={`pref-${p.type}-email`} />
              </div>
            )
          })}
        </div>
      </QueryState>
    </Section>
  )
}
