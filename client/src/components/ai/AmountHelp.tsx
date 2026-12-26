import { Plus, Sparkles } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router-dom"
import { useAiStatus, useUnitHint } from "../../hooks/useAi"
import type { UnitOption } from "../../types/ai.types"
import { formatQuantity, type Unit } from "../../utils/units"
import { Button } from "../shared/Button"
import { AI_SETTINGS, AiError } from "./AiDraftButton"

/** True of anything bought by price, so it is offered even without AI. */
const BY_PRICE: UnitOption = { quantity: 1, unit: "portion", meaning: "The seller cuts or measures it for your money" }

interface Props {
  name: string
  onPick: (quantity: number, unit: Unit) => void
}
/** For "I don't know what to put here": ways the item is usually sold, each filling in the number and the unit together. */
export function AmountHelp({ name, onPick }: Props) {
  const { data: status } = useAiStatus("unit_hint")
  const hint = useUnitHint()
  /** The name the panel was opened for, so a changed name closes it rather than showing the old answer. */
  const [asked, setAsked] = useState<string | null>(null)
  /** Suggestions belong to the name they were asked for. */
  const [found, setFound] = useState<{ name: string; options: UnitOption[] } | null>(null)
  const item = name.trim()
  if (item.length < 2) return null

  const ready = Boolean(status?.available) && (status?.credits?.balance ?? 1) > 0
  const ask = () => {
    setAsked(item)
    if (ready && found?.name !== item) hint.run(item, { onSuccess: (r) => setFound({ name: item, options: r.options }) })
  }
  const suggested = found?.name === item ? found.options : []
  const options = suggested.some((o) => o.unit === BY_PRICE.unit) ? suggested : [...suggested, BY_PRICE]
  const pick = (o: UnitOption) => {
    onPick(o.quantity, o.unit)
    setAsked(null)
  }
  if (asked !== item)
    return (
      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button variant="link" size="sm" className="min-h-9" onClick={ask} icon={<Sparkles className="size-4" aria-hidden />} data-cy="amount-help">
          Not sure? Suggest how many
        </Button>
        {ready && <span className="text-xs text-fg-muted">Sends only the item's name to {status?.providerLabel ?? "the AI provider"}</span>}
      </div>
    )
  return (
    <div className="mt-3 space-y-2.5 border-t border-line pt-3" data-cy="amount-help-panel">
      <p className="text-sm font-medium text-fg" role="status">
        {hint.loading ? `Checking how ${item} is sold…` : `How do you buy ${item}?`}
      </p>
      {!hint.loading && (
        <ul className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {options.map((o) => (
            <li key={o.unit}>
              <button type="button" onClick={() => pick(o)} className="flex min-h-11 w-full items-center gap-2.5 rounded-xl border border-line-strong bg-surface px-3 py-2 text-left hover:bg-subtle" data-cy="amount-option">
                <Plus className="size-4 shrink-0 text-link" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-fg">{formatQuantity(o.quantity, o.unit)}</span>
                  {o.meaning && <span className="block text-xs break-words text-fg-muted">{o.meaning}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <AiError message={hint.error} error={hint.rawError} />
      {!hint.loading && (
        <div className="flex flex-wrap gap-x-4">
          {hint.error && (
            <Button variant="link" size="sm" className="min-h-9" onClick={ask} data-cy="amount-help-retry">
              Try again
            </Button>
          )}
          <Button variant="link" size="sm" className="min-h-9" onClick={() => setAsked(null)} data-cy="amount-help-close">
            Close
          </Button>
        </div>
      )}
      {status && !ready && (
        <p className="text-xs text-fg-muted">
          {status.available ? "You have no AI tokens left, so this is the general answer. " : "AI can suggest more for each item. "}
          <Link to={AI_SETTINGS} className="font-semibold text-link hover:underline">
            {status.available ? "AI settings" : "Set up AI"}
          </Link>
        </p>
      )}
    </div>
  )
}
