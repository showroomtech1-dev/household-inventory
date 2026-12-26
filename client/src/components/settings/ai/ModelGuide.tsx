import type { AiProviderId } from "../../../types/ai.types"
import { PROVIDER_LABELS, PROVIDER_LINKS, TIER_LABELS } from "../../../utils/ai"

/** Plain advice on which model to pick. */
export function ModelGuide({ provider }: { provider: AiProviderId }) {
  return (
    <details className="rounded-xl bg-subtle px-4 py-3 text-sm">
      <summary className="cursor-pointer font-semibold text-fg" data-cy="model-guide">
        Which model should I choose?
      </summary>
      <div className="mt-2 space-y-2 text-fg-muted">
        <p>
          <strong className="font-semibold text-fg">{TIER_LABELS.fast}</strong> is enough for lists and most meals.
        </p>
        <p>
          <strong className="font-semibold text-fg">{TIER_LABELS.balanced}</strong> does better with long or messy lists.
        </p>
        <p>
          <strong className="font-semibold text-fg">{TIER_LABELS.capable}</strong> is best for faint receipts and handwriting, and costs the most.
        </p>
        <p>
          {provider === "ollama" && "On Ollama, only models that can see pictures can read receipts. "}
          <a href={PROVIDER_LINKS[provider].pricing} target="_blank" rel="noreferrer" className="font-semibold text-link hover:underline">
            {PROVIDER_LABELS[provider]} prices
          </a>
        </p>
      </div>
    </details>
  )
}
