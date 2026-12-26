import { RefreshCw, UserCog, UserMinus, UserPlus, X } from "lucide-react"
import { useState } from "react"
import { useAuth } from "../../../contexts/AuthContext"
import { useCan } from "../../../hooks/useCan"
import { useMemberActions, usePeople } from "../../../hooks/useMembers"
import type { Invited, Member, SentInvitation } from "../../../types/member.types"
import { formatDate } from "../../../utils/formatDate"
import { ROLE_LABELS } from "../../../utils/roles"
import { Alert } from "../../shared/Alert"
import { Button } from "../../shared/Button"
import { Avatar, Badge } from "../../shared/Display"
import { RowList, Section } from "../../shared/Layout"
import { Menu } from "../../shared/Menu"
import { ConfirmDialog } from "../../shared/Modal"
import { QueryState } from "../../shared/States"
import { InviteDialog } from "./InviteDialog"
import { RoleDialog } from "./RoleDialog"

type Dialog = { kind: "invite" } | { kind: "role" | "remove"; member: Member } | { kind: "cancel"; invitation: SentInvitation } | null

export function MembersCard() {
  const { me, timeZone } = useAuth()
  const manages = useCan()("member.manage")
  const { data, loading, error, refresh } = usePeople(!me!.viewingSample)
  const { remove, resend, cancel } = useMemberActions()
  const [dialog, setDialog] = useState<Dialog>(null)
  const [result, setResult] = useState<Invited | null>(null)
  const close = () => {
    setDialog(null)
    setResult(null)
  }
  if (me!.viewingSample) return <Alert>You're looking at sample data. Go back to your household to see or invite people.</Alert>
  const removing = dialog?.kind === "remove" ? dialog.member : null
  const cancelling = dialog?.kind === "cancel" ? dialog.invitation : null
  return (
    <Section
      title="People"
      description="Everyone here shares the same lists, stock and meals."
      action={
        manages && (
          <Button size="sm" onClick={() => setDialog({ kind: "invite" })} icon={<UserPlus className="size-4" aria-hidden />} data-cy="member-invite">
            Invite
          </Button>
        )
      }
    >
      <QueryState loading={loading} error={error} onRetry={refresh}>
        <RowList aria-label="People in this household">
          {data?.members.map((m) => (
            <li key={m.userId} className="flex min-h-16 items-center gap-3 py-2.5 pr-2 pl-4" data-cy="member-row">
              <Avatar name={m.fullName} url={m.avatarUrl} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold break-words">
                  {m.fullName}
                  {m.userId === me!.id && <span className="font-normal text-fg-muted"> (you)</span>}
                </p>
                <p className="text-xs break-words text-fg-muted">{m.email ?? `Joined ${formatDate(m.joinedAt, timeZone)}`}</p>
              </div>
              <Badge tone={m.role === "owner" ? "brand" : "neutral"}>{ROLE_LABELS[m.role]}</Badge>
              {manages && (
                <Menu
                  label={`Options for ${m.fullName}`}
                  items={[
                    { label: "Change role", icon: <UserCog aria-hidden />, onSelect: () => setDialog({ kind: "role", member: m }), "data-cy": "member-role" },
                    m.userId !== me!.id && { label: "Remove from household", icon: <UserMinus aria-hidden />, onSelect: () => setDialog({ kind: "remove", member: m }), destructive: true, "data-cy": "member-remove" },
                  ]}
                />
              )}
            </li>
          ))}
          {data?.invitations.map((i) => (
            <li key={i.id} className="flex min-h-16 items-center gap-3 py-2.5 pr-2 pl-4" data-cy="invitation-row">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold wrap-anywhere">{i.email}</p>
                <p className="text-xs text-fg-muted">
                  Invited as {ROLE_LABELS[i.role]}. {i.expired ? "The link has expired." : `Link works until ${formatDate(i.expiresAt, timeZone)}.`}
                </p>
              </div>
              <Badge tone={i.expired ? "warning" : "info"}>{i.expired ? "Expired" : "Waiting"}</Badge>
              <Menu
                label={`Options for the invitation to ${i.email}`}
                items={[
                  { label: "Get a new link", icon: <RefreshCw aria-hidden />, onSelect: () => resend.run(i.id, { onSuccess: setResult }), "data-cy": "invitation-resend" },
                  { label: "Cancel invitation", icon: <X aria-hidden />, onSelect: () => setDialog({ kind: "cancel", invitation: i }), destructive: true, "data-cy": "invitation-cancel" },
                ]}
              />
            </li>
          ))}
        </RowList>
      </QueryState>
      <InviteDialog open={dialog?.kind === "invite"} result={result} onInvited={setResult} onClose={close} />
      <RoleDialog member={dialog?.kind === "role" ? dialog.member : null} onClose={close} />
      <ConfirmDialog
        open={removing !== null}
        title={`Remove ${removing?.fullName ?? "them"}?`}
        message="They lose access straight away. What they added or recorded stays here."
        confirmLabel="Remove"
        destructive
        loading={remove.loading}
        onCancel={close}
        onConfirm={() => removing && remove.run(removing.userId, { onSuccess: close })}
      />
      <ConfirmDialog
        open={cancelling !== null}
        title="Cancel this invitation?"
        message={`The link sent to ${cancelling?.email ?? "them"} stops working.`}
        confirmLabel="Cancel invitation"
        cancelLabel="Keep it"
        destructive
        loading={cancel.loading}
        onCancel={close}
        onConfirm={() => cancelling && cancel.run(cancelling.id, { onSuccess: close })}
      />
    </Section>
  )
}
