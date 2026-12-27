import { useState, type FormEvent } from "react"
import { useHouseholdMoves } from "../../../hooks/useMembers"
import type { MyHousehold } from "../../../types/member.types"
import { plural } from "../../../utils/labels"
import { Button } from "../../shared/Button"
import { Input } from "../../shared/Field"
import { Modal } from "../../shared/Modal"

const plain = (s: string) => s.trim().replace(/\s+/g, " ").replace(/[‘’]/g, "'").toLowerCase()

interface Props {
  household: MyHousehold | null
  /** The only one they're in, so a new one takes its place. */
  last: boolean
  onClose: () => void
}
/** Asks for the name, so the wrong household can't go with one tap. */
export function DeleteHouseholdDialog({ household, last, onClose }: Props) {
  return (
    <Modal open={household !== null} onClose={onClose} title={`Delete ${household?.name ?? "household"}?`} description="Its stock, lists, meals, trips, prices and reports go with it. You can't undo this." data-cy="delete-household-dialog">
      {household && <Fields household={household} last={last} onClose={onClose} />}
    </Modal>
  )
}
function Fields({ household, last, onClose }: Props & { household: MyHousehold }) {
  const { remove } = useHouseholdMoves()
  const [typed, setTyped] = useState("")
  const matches = plain(typed) === plain(household.name)
  const others = household.people - 1
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (matches) remove.run(household, { onSuccess: onClose })
  }
  return (
    <form onSubmit={submit} className="space-y-4 pb-[env(safe-area-inset-bottom)]">
      {others > 0 && <p className="text-sm font-semibold text-fg">{plural(others, "other person", "other people")} will lose it too.</p>}
      {last && <p className="text-sm text-fg-muted">It's your only household, so you'll start again with a new, empty one.</p>}
      <Input label={`Type “${household.name}” to confirm`} autoComplete="off" autoCapitalize="none" value={typed} onChange={(e) => setTyped(e.target.value)} data-cy="delete-household-name" />
      <div className="flex gap-2.5 *:flex-1 sm:justify-end sm:*:flex-none">
        <Button variant="secondary" onClick={onClose} data-cy="delete-household-cancel">
          Cancel
        </Button>
        <Button type="submit" variant="danger" loading={remove.loading} disabled={!matches} data-cy="delete-household-ok">
          Delete household
        </Button>
      </div>
    </form>
  )
}
