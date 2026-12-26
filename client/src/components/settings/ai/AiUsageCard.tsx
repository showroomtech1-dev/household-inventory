import { useState } from "react"
import { useAiUsageReport } from "../../../hooks/useAiCredits"
import { FEATURES, formatTokens } from "../../../utils/ai"
import { plural } from "../../../utils/labels"
import { StatCard } from "../../shared/Display"
import { RowList, Section } from "../../shared/Layout"
import { SegmentedControl } from "../../shared/Navigation"
import { QueryState } from "../../shared/States"

const PERIODS = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
] as const
type Period = (typeof PERIODS)[number]["value"]
/** Mirrors AiErrorKind on the server, in plain words. */
const FAILURES: Record<string, string> = {
  auth: "Key refused",
  account: "Plan, quota or balance",
  rate_limit: "Too many requests",
  invalid_request: "Model couldn't do it",
  refused: "AI declined",
  truncated: "Answer cut off",
  unavailable: "Provider didn't respond",
  bad_output: "Answer not usable",
}

/** Counts only: no words, photos or answers are ever kept. */
export function AiUsageCard() {
  const [days, setDays] = useState<Period>("30")
  const { data, loading, fetching, error, refresh } = useAiUsageReport(Number(days))
  return (
    <Section title="Shared key use" description="Counts only. What people typed and what the AI answered are never kept.">
      <SegmentedControl label="Period" value={days} options={[...PERIODS]} onChange={setDays} className="mb-3" data-cy="ai-usage-period" />
      <QueryState loading={loading} error={error} onRetry={refresh} stale={fetching} empty={data?.requests === 0} emptyState={<p className="py-4 text-center text-sm text-fg-muted">Nobody used the shared key in this time.</p>}>
        {data && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard label="Requests" value={data.requests.toLocaleString("en")} />
              <StatCard label="Failed" value={data.failures.toLocaleString("en")} />
              <StatCard label="Tokens" value={formatTokens(data.tokens)} />
              <StatCard label="People" value={data.people.toLocaleString("en")} detail={`${(data.averageMs / 1000).toFixed(1)} s on average`} />
            </div>
            <RowList aria-label="By task">
              {data.byFeature.map((f) => (
                <li key={f.feature} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span className="min-w-0 font-medium text-fg">{FEATURES[f.feature]?.label ?? f.feature}</span>
                  <span className="text-right text-xs text-fg-muted">
                    {plural(f.requests, "request")}, {formatTokens(f.tokens)} tokens
                    {f.failures > 0 && `, ${f.failures} failed`}
                  </span>
                </li>
              ))}
            </RowList>
            {data.byFailure.length > 0 && <p className="text-sm text-fg-muted">Why some failed: {data.byFailure.map((f) => `${FAILURES[f.errorKind] ?? f.errorKind} (${f.count})`).join(", ")}.</p>}
          </div>
        )}
      </QueryState>
    </Section>
  )
}
