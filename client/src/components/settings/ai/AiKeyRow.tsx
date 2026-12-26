import { Check, Pencil, Star, Trash2 } from "lucide-react"
import { memo } from "react"
import { useAuth } from "../../../contexts/AuthContext"
import type { AiKey, AiKeyUsage } from "../../../types/ai.types"
import { formatTokens, keyLabel, PROVIDER_LABELS } from "../../../utils/ai"
import { cn } from "../../../utils/cn"
import { formatTime } from "../../../utils/formatDate"
import { plural } from "../../../utils/labels"
import { Button } from "../../shared/Button"
import { Badge } from "../../shared/Display"
import { Menu } from "../../shared/Menu"

export interface KeyHandlers {
  onUse: (key: AiKey) => void
  onModel: (key: AiKey, model: string) => void
  onChange: (key: AiKey) => void
  onStars: (key: AiKey) => void
  onRemove: (key: AiKey) => void
}
interface Props extends KeyHandlers {
  aiKey: AiKey
  usage: AiKeyUsage[]
  busy: boolean
}
export const AiKeyRow = memo(({ aiKey: k, usage, busy, ...on }: Props) => {
  const { timeZone } = useAuth()
  const name = keyLabel(k)
  const chips = [...new Set([k.model, ...k.favoriteModels])]
  return (
    <li className="space-y-3 py-4 pr-2 pl-4" data-cy="ai-key-row">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold break-words text-fg">
            {name}
            {k.isActive && (
              <Badge tone="success" icon={<Check className="size-3.5" aria-hidden />}>
                In use
              </Badge>
            )}
          </p>
          <p className="mt-0.5 text-xs wrap-anywhere text-fg-muted">
            {k.name && `${PROVIDER_LABELS[k.provider]}${k.keyLast4 ? ` ending ${k.keyLast4}` : ""}. `}
            {k.baseUrl && `${k.baseUrl}. `}
            {chips.length === 1 && `Model: ${k.model}`}
          </p>
        </div>
        {!k.isActive && (
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => on.onUse(k)} data-cy="ai-key-use">
            Use this
          </Button>
        )}
        <Menu
          label={`Options for ${name}`}
          items={[
            { label: "Change key or model", icon: <Pencil aria-hidden />, onSelect: () => on.onChange(k), "data-cy": "ai-key-change" },
            { label: "Star models", icon: <Star aria-hidden />, onSelect: () => on.onStars(k), "data-cy": "ai-key-stars" },
            { label: "Remove", icon: <Trash2 aria-hidden />, onSelect: () => on.onRemove(k), destructive: true, "data-cy": "ai-key-remove" },
          ]}
        />
      </div>
      {chips.length > 1 && (
        <div role="group" aria-label={`Model for ${name}`} className="flex flex-wrap gap-2 pr-2">
          {chips.map((model) => {
            const active = model === k.model
            return (
              <button
                key={model}
                type="button"
                aria-pressed={active}
                disabled={busy || active}
                onClick={() => on.onModel(k, model)}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 text-left text-xs font-medium break-all",
                  active ? "border-brand bg-brand text-on-brand" : "border-line-strong bg-surface text-fg-muted hover:text-fg",
                )}
                data-cy="ai-key-chip"
              >
                {active && <Check className="size-3.5 shrink-0" aria-hidden />}
                {model}
              </button>
            )
          })}
        </div>
      )}
      {usage.length > 0 && (
        <ul className="space-y-0.5 pr-2 text-xs text-fg-muted" aria-label="Used today">
          {usage.map((u) => (
            <li key={u.model} className="break-words">
              Today, {u.model}: {plural(u.requests, "request")}, {formatTokens(u.tokens)} tokens
              {u.limitHitAt && <strong className="font-semibold text-danger">. Limit hit at {formatTime(u.limitHitAt, timeZone)}</strong>}
            </li>
          ))}
        </ul>
      )}
    </li>
  )
})
AiKeyRow.displayName = "AiKeyRow"
