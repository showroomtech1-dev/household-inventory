import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useCreditAccounts, useCreditActions, useCreditSummary } from "../../../hooks/useAiCredits"
import { useDebounce } from "../../../hooks/useDebounce"
import type { CreditAccount } from "../../../types/ai.types"
import { formatTokens } from "../../../utils/ai"
import { noteField, toNumber } from "../../../utils/formSchemas"
import { plural } from "../../../utils/labels"
import { FormError } from "../../shared/Alert"
import { Button } from "../../shared/Button"
import { Card } from "../../shared/Display"
import { Input, SearchInput, Switch } from "../../shared/Field"
import { RowList, Section } from "../../shared/Layout"
import { Modal } from "../../shared/Modal"
import { Pagination } from "../../shared/Navigation"
import { QueryState } from "../../shared/States"

/** Mirrors the backend grantSchema. */
const MAX_GRANT = 100_000_000
const grantForm = z.object({
  tokens: z.string().transform((v, ctx) => {
    const n = toNumber(v)
    if (Number.isInteger(n) && n !== 0 && Math.abs(n) <= MAX_GRANT) return n
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: Math.abs(n) > MAX_GRANT ? "That's too many at once" : "Enter a whole number" })
    return z.NEVER
  }),
  note: noteField(200),
})
function GrantForm({ account, onClose }: { account: CreditAccount; onClose: () => void }) {
  const { grant } = useCreditActions()
  const { register, handleSubmit, formState } = useForm<z.input<typeof grantForm>, unknown, z.output<typeof grantForm>>({ resolver: zodResolver(grantForm), defaultValues: { tokens: "", note: "" } })
  const { errors } = formState
  return (
    <form onSubmit={(e) => void handleSubmit((v) => grant.run({ userId: account.userId, ...v }, { onSuccess: onClose }))(e)} noValidate className="space-y-4 pb-[env(safe-area-inset-bottom)]">
      <Input
        label="Tokens to add"
        placeholder="e.g. 100,000"
        autoComplete="off"
        hint={`They have ${account.balance.toLocaleString("en")}. Use a minus sign to take some back.`}
        error={errors.tokens?.message}
        {...register("tokens")}
        data-cy="ai-grant-tokens"
      />
      <Input label="Note (optional)" hint="They can see this." error={errors.note?.message} {...register("note")} data-cy="ai-grant-note" />
      <FormError message={grant.error} />
      <Button type="submit" className="w-full" loading={grant.loading} data-cy="ai-grant-save">
        Update balance
      </Button>
    </form>
  )
}

/** Who may spend how much on the shared key. */
export function AiCreditsAdminCard() {
  const [search, setSearch] = useState("")
  const term = useDebounce(search.trim(), 300)
  const summary = useCreditSummary()
  const accounts = useCreditAccounts(term)
  const { setMetered } = useCreditActions()
  const [granting, setGranting] = useState<CreditAccount | null>(null)
  return (
    <Section title="AI tokens for everyone" description="Everyone starts with none, so nobody can use the shared key until you give them some.">
      <QueryState loading={summary.loading} error={summary.error} onRetry={summary.refresh}>
        {summary.data && (
          <Card className="mb-3">
            <div className="flex items-start gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-fg">Count tokens on the shared key</p>
                <p className="mt-0.5 text-xs text-fg-muted">{summary.data.metered ? "People can spend up to their balance." : "Off: anyone signed in can use the shared key without a limit."}</p>
              </div>
              <Switch label="Count tokens on the shared key" checked={summary.data.metered} disabled={setMetered.loading || summary.fetching} onChange={(on) => setMetered.run(on)} data-cy="ai-metering" />
            </div>
            <p className="mt-3 border-t border-line pt-3 text-sm text-fg-muted">
              {plural(summary.data.peopleWithTokens, "person", "people")} with {formatTokens(summary.data.totalBalance)} tokens between them. {formatTokens(summary.data.usedLast30Days)} used in 30 days.
            </p>
          </Card>
        )}
      </QueryState>
      <SearchInput label="Search people" placeholder="Name or email" value={search} onChange={setSearch} className="mb-3" data-cy="ai-people-search" />
      <QueryState
        loading={accounts.loading}
        error={accounts.error}
        onRetry={accounts.refresh}
        stale={accounts.fetching}
        empty={!accounts.items.length}
        emptyState={<p className="py-4 text-center text-sm text-fg-muted">{term ? `Nobody matches “${term}”.` : "Nobody has signed up yet."}</p>}
      >
        <RowList aria-label="Token balances">
          {accounts.items.map((a) => (
            <li key={a.userId} className="flex items-center gap-3 py-3 pr-3 pl-4" data-cy="ai-account">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-fg">{a.fullName}</span>
                <span className="block truncate text-xs text-fg-muted">{a.email}</span>
                <span className="block text-xs text-fg-muted">
                  {a.balance.toLocaleString("en")} left, {formatTokens(a.usedLast30Days)} used in 30 days
                </span>
              </span>
              <Button size="sm" variant="secondary" aria-label={`Change tokens for ${a.fullName}`} onClick={() => setGranting(a)} data-cy="ai-grant">
                Give tokens
              </Button>
            </li>
          ))}
        </RowList>
        <Pagination meta={accounts.meta} total={accounts.total} page={accounts.page} goToPage={accounts.goToPage} />
      </QueryState>
      <Modal open={granting !== null} title={`Tokens for ${granting?.fullName ?? ""}`} onClose={() => setGranting(null)} size="sm" data-cy="ai-grant-dialog">
        {granting && <GrantForm account={granting} onClose={() => setGranting(null)} />}
      </Modal>
    </Section>
  )
}
