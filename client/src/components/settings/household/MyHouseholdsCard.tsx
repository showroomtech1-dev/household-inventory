import { Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { useAuth } from "../../../contexts/AuthContext"
import { useHouseholdMoves, useMyHouseholds, usePeople } from "../../../hooks/useMembers"
import type { MyHousehold } from "../../../types/member.types"
import { ROLE_LABELS } from "../../../utils/roles"
import { Button, IconButton } from "../../shared/Button"
import { Badge } from "../../shared/Display"
import { AddHouseholdDialog } from "../../layout/AddHouseholdDialog"
import { RowList, Section } from "../../shared/Layout"
import { ConfirmDialog } from "../../shared/Modal"
import { QueryState } from "../../shared/States"
import { DeleteHouseholdDialog } from "./DeleteHouseholdDialog"

/** Invitations waiting for you, the households you're in, and the way out of this one. */
export function MyHouseholdsCard() {
  const { me } = useAuth()
  const { data, loading, error, refresh } = useMyHouseholds()
  const { open, leave, accept, decline } = useHouseholdMoves()
  const { data: people } = usePeople(!me!.viewingSample)
  // The only owner has to hand over first.
  const canLeave = !me!.viewingSample && (me!.role !== "owner" || (people?.members.filter((m) => m.role === "owner").length ?? 0) > 1)
  const [leaving, setLeaving] = useState(false)
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState<MyHousehold | null>(null)
  const invitations = data?.invitations ?? []
  const households = data?.households ?? []
  return (
    <>
      {invitations.length > 0 && (
        <Section title="Invitations for you">
          <RowList aria-label="Invitations for you">
            {invitations.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3 px-4 py-3" data-cy="received-invitation">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="text-sm font-semibold break-words">{i.householdName}</p>
                  <p className="text-xs text-fg-muted">
                    {i.invitedBy ? `${i.invitedBy} invited you` : "You're invited"} as {ROLE_LABELS[i.role]}
                  </p>
                </div>
                <Button size="sm" variant="ghost" loading={decline.variables === i.id} onClick={() => decline.run(i.id)} data-cy="received-decline">
                  Decline
                </Button>
                <Button size="sm" loading={accept.variables === i.id} onClick={() => accept.run(i.id)} data-cy="received-accept">
                  Join
                </Button>
              </li>
            ))}
          </RowList>
        </Section>
      )}
      <QueryState loading={loading} error={error} onRetry={refresh}>
        {households.length > 0 && (
          <Section
            title="Your households"
            description={households.length > 1 ? "You see one at a time. Nothing moves between them." : "Look after another home too? Add it and switch between them."}
            action={
              <Button variant="secondary" size="sm" icon={<Plus className="size-4" aria-hidden />} onClick={() => setAdding(true)} data-cy="household-add">
                Add
              </Button>
            }
          >
            <RowList aria-label="Your households">
              {households.map((h) => (
                <li key={h.id} className="flex min-h-14 items-center gap-3 px-4 py-2.5" data-cy="household-row">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold break-words">{h.name}</p>
                    <p className="text-xs text-fg-muted">{ROLE_LABELS[h.role]}</p>
                  </div>
                  {h.current ? (
                    <Badge tone="success">Open now</Badge>
                  ) : (
                    <Button size="sm" variant="secondary" loading={open.variables === h.id} onClick={() => open.run(h.id)} data-cy="household-open">
                      Switch
                    </Button>
                  )}
                  {h.role === "owner" && (
                    <IconButton label={`Delete ${h.name}`} className="-mr-2" onClick={() => setDeleting(h)} data-cy="household-delete">
                      <Trash2 className="size-4.5" aria-hidden />
                    </IconButton>
                  )}
                </li>
              ))}
            </RowList>
          </Section>
        )}
      </QueryState>
      {canLeave && (
        <Button variant="secondary" onClick={() => setLeaving(true)} data-cy="household-leave">
          Leave household
        </Button>
      )}
      <AddHouseholdDialog open={adding} onClose={() => setAdding(false)} />
      <DeleteHouseholdDialog household={deleting} last={households.length === 1} onClose={() => setDeleting(null)} />
      <ConfirmDialog
        open={leaving}
        title={`Leave ${me!.household.name}?`}
        message="You'll need a new invitation to come back. What you added or recorded stays there."
        confirmLabel="Leave"
        destructive
        loading={leave.loading}
        onCancel={() => setLeaving(false)}
        onConfirm={() => leave.run(undefined, { onSuccess: () => setLeaving(false) })}
      />
    </>
  )
}
