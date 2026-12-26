import { useState } from "react"
import { useAuth } from "../../../contexts/AuthContext"
import { useAiStatus } from "../../../hooks/useAi"
import { useCreditActions, useCreditHistory } from "../../../hooks/useAiCredits"
import type { CreditTransaction } from "../../../types/ai.types"
import { FEATURES } from "../../../utils/ai"
import { cn } from "../../../utils/cn"
import { formatDateTime } from "../../../utils/formatDate"
import { plural } from "../../../utils/labels"
import { Button } from "../../shared/Button"
import { Card } from "../../shared/Display"
import { RowList, Section } from "../../shared/Layout"
import { ConfirmDialog } from "../../shared/Modal"
import { Pagination } from "../../shared/Navigation"
import { QueryState } from "../../shared/States"

const describe = (t: CreditTransaction) => (t.type === "usage" ? (t.feature ? FEATURES[t.feature].label : "Used") : t.amount > 0 ? "Tokens added" : "Tokens taken back")

/** Your own balance on the shared key, and where it went. */
export function AiCreditsCard() {
  const { timeZone } = useAuth()
  const { data: status } = useAiStatus()
  const history = useCreditHistory()
  const { countHistory, clearHistory } = useCreditActions()
  const [clearing, setClearing] = useState<number | null>(null)
  if (!status?.credits && !history.total) return null
  return (
    <Section
      title="Your AI tokens"
      description="Spent only when you use the shared key. A failed answer costs nothing."
      action={
        history.total > 0 && (
          <Button size="sm" variant="secondary" loading={countHistory.loading} onClick={() => countHistory.run(undefined, { onSuccess: (r) => setClearing(r.count) })} data-cy="ai-history-clear">
            Clear history
          </Button>
        )
      }
    >
      {status?.credits && (
        <Card className="mb-3">
          <p className="text-sm text-fg-muted">Left to use</p>
          <p className={cn("mt-1 font-display text-3xl font-semibold", status.credits.balance <= 0 ? "text-danger" : "text-fg")} data-cy="ai-balance">
            {status.credits.balance.toLocaleString("en")}
          </p>
          {status.credits.balance <= 0 && <p className="mt-1 text-sm text-fg-muted">Ask whoever runs HomeStock for more, or add your own key above.</p>}
        </Card>
      )}
      <QueryState
        loading={history.loading}
        error={history.error}
        onRetry={history.refresh}
        stale={history.fetching}
        empty={!history.items.length}
        emptyState={<p className="text-sm text-fg-muted">Nothing here yet. What you use and what you're given will show up here.</p>}
      >
        <RowList aria-label="Token history">
          {history.items.map((t) => (
            <li key={t.id} className="flex items-center gap-3 px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium break-words text-fg">{describe(t)}</span>
                <span className="block text-xs break-words text-fg-muted">
                  {formatDateTime(t.createdAt, timeZone)}
                  {t.note && `. ${t.note}`}
                </span>
              </span>
              <span className="text-right text-sm font-semibold tabular-nums">
                {t.amount > 0 ? "+" : "−"}
                {Math.abs(t.amount).toLocaleString("en")}
                <span className="block text-xs font-normal text-fg-muted">{t.balanceAfter.toLocaleString("en")} left</span>
              </span>
            </li>
          ))}
        </RowList>
        <Pagination meta={history.meta} total={history.total} page={history.page} goToPage={history.goToPage} />
      </QueryState>
      <ConfirmDialog
        open={clearing !== null}
        title="Clear your token history?"
        message={`${plural(clearing ?? 0, "entry", "entries")} will be hidden from you. Your balance doesn't change.`}
        confirmLabel="Clear"
        loading={clearHistory.loading}
        onCancel={() => setClearing(null)}
        onConfirm={() => clearHistory.run(undefined, { onSuccess: () => setClearing(null) })}
      />
    </Section>
  )
}
