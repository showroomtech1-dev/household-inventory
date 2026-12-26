import { useState } from "react"
import { useMealActions, useMealTemplates } from "../../hooks/useMeals"
import { plural } from "../../utils/labels"
import { Button } from "../shared/Button"
import { Checkbox } from "../shared/Field"
import { Modal } from "../shared/Modal"
import { QueryState } from "../shared/States"

/** Ready-made meals to copy. Their quantities are a starting point, not a rule. */
export function TemplatesDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, loading, error, refresh } = useMealTemplates(open)
  const { addTemplates } = useMealActions()
  const [keys, setKeys] = useState<string[]>([])
  const close = () => {
    setKeys([])
    onClose()
  }
  return (
    <Modal
      open={open}
      onClose={close}
      title="Starter meals"
      description="Copy the ones you cook, then change the ingredients and quantities to suit your home."
      data-cy="templates-dialog"
      footer={
        <Button loading={addTemplates.loading} disabled={!keys.length} onClick={() => addTemplates.run(keys, { onSuccess: close })} data-cy="templates-add">
          {keys.length ? `Add ${plural(keys.length, "meal")}` : "Choose meals to add"}
        </Button>
      }
    >
      <QueryState loading={loading} error={error} onRetry={refresh}>
        <ul className="divide-y divide-line">
          {data?.map((t) => (
            <li key={t.key} className="py-2.5">
              <Checkbox
                label={t.name}
                hint={t.added ? "Already in your meals" : t.ingredients.map((i) => i.name).join(", ")}
                disabled={t.added}
                checked={t.added || keys.includes(t.key)}
                onChange={(e) => setKeys((k) => (e.target.checked ? [...k, t.key] : k.filter((x) => x !== t.key)))}
                data-cy={`template-${t.key}`}
              />
            </li>
          ))}
        </ul>
      </QueryState>
    </Modal>
  )
}
