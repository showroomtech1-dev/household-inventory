import { ChevronDown } from "lucide-react"
import type { ChangeEvent } from "react"
import { useAuth } from "../../../contexts/AuthContext"
import type { AiKeyUsage, AiModel } from "../../../types/ai.types"
import { groupModels, TIER_LABELS } from "../../../utils/ai"
import { formatTime } from "../../../utils/formatDate"
import { FieldShell } from "../../shared/Field"

interface Props {
  label: string
  value: string
  onChange: (model: string) => void
  models: AiModel[]
  favourites?: string[]
  /** Today's use of this key's models. */
  usage?: AiKeyUsage[]
  loading?: boolean
  disabled?: boolean
  error?: string
  hint?: string
  hideLabel?: boolean
  "data-cy"?: string
}
/** Every model picker: starred models first, each with what is known about it. */
export function ModelSelect({ label, value, onChange, models, favourites = [], usage = [], loading, disabled, error, hint, hideLabel, ...rest }: Props) {
  const { timeZone } = useAuth()
  const { starred, others } = groupModels(models, favourites, value || undefined)
  const describe = (m: AiModel) => {
    const today = usage.find((u) => u.model === m.id)
    return [m.label, m.tier && TIER_LABELS[m.tier], today && `${today.requests} today`, today?.limitHitAt && `limit hit at ${formatTime(today.limitHitAt, timeZone)}`].filter(Boolean).join(" · ")
  }
  const items = (list: AiModel[]) =>
    list.map((m) => (
      <option key={m.id} value={m.id}>
        {describe(m)}
      </option>
    ))
  return (
    <FieldShell {...{ label, error, hideLabel }} hint={loading ? "Loading models…" : hint}>
      {(field) => (
        <div className="relative">
          <select className="control h-11 appearance-none truncate pr-9" value={value} disabled={disabled} onChange={(e: ChangeEvent<HTMLSelectElement>) => onChange(e.target.value)} {...field} {...rest}>
            {!value && <option value="">Choose a model</option>}
            {starred.length > 0 && <optgroup label="Starred">{items(starred)}</optgroup>}
            {others.length > 0 && (starred.length > 0 ? <optgroup label="All models">{items(others)}</optgroup> : items(others))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-fg-subtle" aria-hidden />
        </div>
      )}
    </FieldShell>
  )
}
