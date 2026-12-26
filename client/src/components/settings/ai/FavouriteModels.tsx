import { Star } from "lucide-react"
import { useState } from "react"
import { useAiKeyActions, useAiKeyModels } from "../../../hooks/useAiKeys"
import type { AiKey, AiKeyScope } from "../../../types/ai.types"
import { groupModels, MAX_FAVOURITES, TIER_LABELS } from "../../../utils/ai"
import { cn } from "../../../utils/cn"
import { SearchInput } from "../../shared/Field"
import { QueryState } from "../../shared/States"

/** `refreshing` keeps the stars still until the saved list is back, so two quick taps can't undo each other. */
export function FavouriteModels({ scope, aiKey, refreshing }: { scope: AiKeyScope; aiKey: AiKey; refreshing: boolean }) {
  const { data, loading, error, refresh } = useAiKeyModels(scope, aiKey.id)
  const { setFavourites } = useAiKeyActions(scope)
  const [search, setSearch] = useState("")
  const stars = aiKey.favoriteModels
  const { starred, others } = groupModels(data ?? [], stars)
  const term = search.trim().toLowerCase()
  const shown = [...starred, ...others].filter((m) => !term || `${m.label} ${m.id}`.toLowerCase().includes(term))
  const busy = setFavourites.loading || refreshing
  const toggle = (id: string) => setFavourites.run({ id: aiKey.id, models: stars.includes(id) ? stars.filter((s) => s !== id) : [...stars, id] })
  return (
    <div className="space-y-3">
      <p className="text-sm text-fg-muted">
        If a model hits its limit, the next starred one takes over, in this order. {stars.length} of {MAX_FAVOURITES} starred.
      </p>
      <SearchInput label="Search models" value={search} onChange={setSearch} data-cy="ai-models-search" />
      <QueryState
        loading={loading}
        error={data || stars.length ? null : error}
        onRetry={refresh}
        empty={!shown.length}
        emptyState={<p className="py-6 text-center text-sm text-fg-muted">{term ? `No model matches “${search.trim()}”.` : "This key lists no models."}</p>}
      >
        <ul className="divide-y divide-line">
          {shown.map((m) => {
            const on = stars.includes(m.id)
            return (
              <li key={m.id} className="flex min-h-13 items-center gap-2 py-1">
                <span className="min-w-0 flex-1 text-sm break-words">
                  <span className="font-medium text-fg">{m.label}</span>
                  {m.tier && <span className="block text-xs text-fg-muted">{TIER_LABELS[m.tier]}</span>}
                  {data && !data.some((d) => d.id === m.id) && <span className="block text-xs text-warning">No longer offered</span>}
                </span>
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={`Star ${m.label}`}
                  disabled={busy || (!on && stars.length >= MAX_FAVOURITES)}
                  onClick={() => toggle(m.id)}
                  className="grid size-11 shrink-0 place-items-center rounded-xl text-fg-muted hover:bg-subtle disabled:opacity-50"
                  data-cy="ai-model-star"
                >
                  <Star className={cn("size-5", on && "fill-accent text-accent")} aria-hidden />
                </button>
              </li>
            )
          })}
        </ul>
      </QueryState>
    </div>
  )
}
