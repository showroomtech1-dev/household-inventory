import { useAiKeyActions, useAiKeyModels } from "../../../hooks/useAiKeys"
import type { AiFeature, AiKey, AiKeyScope, AiKeyUsage } from "../../../types/ai.types"
import { FEATURES, keyLabel } from "../../../utils/ai"
import { Select } from "../../shared/Field"
import { ModelSelect } from "./ModelSelect"

function FeatureRow({ scope, feature, keys, usage }: { scope: AiKeyScope; feature: AiFeature; keys: AiKey[]; usage: AiKeyUsage[] }) {
  const { pin, unpin } = useAiKeyActions(scope)
  const pinned = keys.find((k) => k.featureModels[feature]) ?? null
  const { data, loading } = useAiKeyModels(scope, pinned?.id ?? null)
  const { label, hint } = FEATURES[feature]
  const busy = pin.loading || unpin.loading
  // Another key opens other models, so its own model is the starting point.
  const chooseKey = (id: string) => {
    const key = keys.find((k) => k.id === id)
    if (key) pin.run({ feature, keyId: key.id, model: key.model })
    else unpin.run(feature)
  }
  return (
    <li className="space-y-3 py-4 first:pt-3 last:pb-0" data-cy={`ai-feature-${feature}`}>
      <div>
        <p className="text-sm font-semibold text-fg">{label}</p>
        <p className="text-xs text-fg-muted">{hint}</p>
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <Select
          label={`Key for ${label}`}
          hideLabel
          placeholder="Default (key in use)"
          options={keys.map((k) => ({ value: k.id, label: keyLabel(k) }))}
          value={pinned?.id ?? ""}
          disabled={busy}
          onChange={(e) => chooseKey(e.target.value)}
          data-cy="ai-feature-key"
        />
        {pinned && (
          <ModelSelect
            key={pinned.id}
            label={`Model for ${label}`}
            hideLabel
            value={pinned.featureModels[feature] ?? ""}
            onChange={(model) => model && pin.run({ feature, keyId: pinned.id, model })}
            models={data ?? []}
            favourites={pinned.favoriteModels}
            usage={usage.filter((u) => u.credentialId === pinned.id)}
            loading={loading}
            disabled={busy}
            data-cy="ai-feature-model"
          />
        )}
      </div>
    </li>
  )
}

/** A cheap model for lists and a sharper one for receipts, say. Saved as soon as it is chosen. */
export function AiFeatureModels({ scope, keys, usage }: { scope: AiKeyScope; keys: AiKey[]; usage: AiKeyUsage[] }) {
  return (
    <details className="mt-3 rounded-2xl border border-line bg-surface px-4 py-3.5 shadow-card">
      <summary className="cursor-pointer text-sm font-semibold text-fg" data-cy={`ai-features-${scope}`}>
        Use a different model for some tasks
      </summary>
      <ul className="divide-y divide-line">
        {(Object.keys(FEATURES) as AiFeature[]).map((feature) => (
          <FeatureRow key={feature} scope={scope} feature={feature} keys={keys} usage={usage} />
        ))}
      </ul>
    </details>
  )
}
