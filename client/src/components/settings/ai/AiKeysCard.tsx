import { KeyRound, Plus } from "lucide-react"
import { useState } from "react"
import { useAiKeyActions, useAiKeys, useAiKeyUsage } from "../../../hooks/useAiKeys"
import type { AiKey, AiKeyScope } from "../../../types/ai.types"
import { keyLabel } from "../../../utils/ai"
import { Alert } from "../../shared/Alert"
import { Button } from "../../shared/Button"
import { RowList, Section } from "../../shared/Layout"
import { ConfirmDialog, Modal } from "../../shared/Modal"
import { EmptyState, QueryState } from "../../shared/States"
import { AiFeatureModels } from "./AiFeatureModels"
import { AiKeyForm } from "./AiKeyForm"
import { AiKeyRow } from "./AiKeyRow"
import { FavouriteModels } from "./FavouriteModels"

const TEXT: Record<AiKeyScope, { title: string; description: string; empty: string }> = {
  own: {
    title: "Your API keys",
    description: "Your own key is used before the shared one, and is billed to you by the provider. Only you can use it.",
    empty: "Add a key from Anthropic, OpenAI, Google Gemini or Ollama to use AI on your own account.",
  },
  platform: { title: "Shared API keys", description: "Used by everyone who hasn't added their own. The provider bills you.", empty: "Add a key and everyone with AI tokens can use it." },
}

export function AiKeysCard({ scope }: { scope: AiKeyScope }) {
  const { data, loading, fetching, error, refresh } = useAiKeys(scope)
  const { data: usage } = useAiKeyUsage(scope)
  const { activate, setModel, remove } = useAiKeyActions(scope)
  /** "new" while adding. */
  const [editing, setEditing] = useState<AiKey | "new" | null>(null)
  const [starring, setStarring] = useState<string | null>(null)
  const [removing, setRemoving] = useState<AiKey | null>(null)
  const text = TEXT[scope]
  const keys = data?.keys ?? []
  const locked = data?.storageReady === false
  const starKey = keys.find((k) => k.id === starring)
  const addButton = (
    <Button size="sm" disabled={!data || locked} onClick={() => setEditing("new")} icon={<Plus className="size-4" aria-hidden />} data-cy={`ai-key-add-${scope}`}>
      Add key
    </Button>
  )
  return (
    <Section title={text.title} description={text.description} action={keys.length > 0 && addButton}>
      {locked && (
        <Alert tone="warning" className="mb-4">
          Keys can't be saved yet: the server needs its <code>AI_KEYS_SECRET</code> setting first.
        </Alert>
      )}
      <QueryState loading={loading} error={error} onRetry={refresh} empty={!keys.length} emptyState={<EmptyState compact icon={<KeyRound aria-hidden />} title="No key yet" message={text.empty} action={addButton} />}>
        <RowList aria-label={text.title}>
          {keys.map((k) => (
            <AiKeyRow
              key={k.id}
              aiKey={k}
              usage={(usage ?? []).filter((u) => u.credentialId === k.id)}
              busy={activate.loading || setModel.loading || fetching}
              onUse={(key) => activate.run(key.id)}
              onModel={(key, model) => setModel.run({ id: key.id, model })}
              onChange={setEditing}
              onStars={(key) => setStarring(key.id)}
              onRemove={setRemoving}
            />
          ))}
        </RowList>
        <AiFeatureModels scope={scope} keys={keys} usage={usage ?? []} />
      </QueryState>
      <Modal open={editing !== null} title={editing === "new" ? "Add an API key" : editing ? `Change ${keyLabel(editing)}` : ""} onClose={() => setEditing(null)} data-cy="ai-key-dialog">
        {editing && <AiKeyForm scope={scope} current={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      </Modal>
      <Modal open={starKey !== undefined} title="Star models" description={starKey && keyLabel(starKey)} onClose={() => setStarring(null)} data-cy="ai-stars-dialog">
        {starKey && <FavouriteModels scope={scope} aiKey={starKey} refreshing={fetching} />}
      </Modal>
      <ConfirmDialog
        open={removing !== null}
        title={`Remove ${removing ? keyLabel(removing) : "key"}?`}
        message={
          removing?.isActive && keys.length > 1
            ? "Another saved key takes over. To use this one again you would have to enter it again."
            : `${scope === "platform" ? "Everyone relying on it loses AI. " : ""}To use it again you would have to enter it again.`
        }
        confirmLabel="Remove"
        destructive
        loading={remove.loading}
        onCancel={() => setRemoving(null)}
        onConfirm={() => removing && remove.run(removing.id, { onSuccess: () => setRemoving(null) })}
      />
    </Section>
  )
}
