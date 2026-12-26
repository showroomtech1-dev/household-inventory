import { zodResolver } from "@hookform/resolvers/zod"
import { Copy } from "lucide-react"
import { useForm, useWatch } from "react-hook-form"
import { z } from "zod"
import { useToast } from "../../../contexts/ToastContext"
import { useMemberActions } from "../../../hooks/useMembers"
import type { Invited } from "../../../types/member.types"
import { INVITE_ROLES, ROLE_HINTS, roleOptions } from "../../../utils/roles"
import { Alert, FormError } from "../../shared/Alert"
import { Button } from "../../shared/Button"
import { Input, Select } from "../../shared/Field"
import { Modal } from "../../shared/Modal"

/** Mirrors the backend inviteSchema. */
const schema = z.object({ email: z.string().trim().email("Enter a valid email address"), role: z.enum(["manager", "helper"]) })
type Values = z.infer<typeof schema>

function InviteForm({ onInvited }: { onInvited: (result: Invited) => void }) {
  const { invite } = useMemberActions()
  const { register, control, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "", role: "helper" } })
  const role = useWatch({ control, name: "role" })
  return (
    <form onSubmit={(e) => void handleSubmit((v) => invite.run(v, { onSuccess: onInvited }))(e)} className="space-y-4" noValidate>
      <Input label="Their email" type="email" autoComplete="off" hint="They must sign in to HomeStock with this address." {...register("email")} error={formState.errors.email?.message} data-cy="invite-email" />
      <Select label="Role" options={roleOptions(INVITE_ROLES)} hint={ROLE_HINTS[role]} {...register("role")} data-cy="invite-role" />
      <FormError message={invite.error} />
      <Button type="submit" className="w-full" loading={invite.loading} data-cy="invite-send">
        Send invitation
      </Button>
    </form>
  )
}

/** The link is only ever given here, so it stays up until it's closed. */
function InviteLink({ result, onDone }: { result: Invited; onDone: () => void }) {
  const { notify } = useToast()
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result.link)
      notify("Link copied")
    } catch {
      notify("Couldn't copy it. Press and hold the link to copy it yourself.", "error")
    }
  }
  return (
    <div className="space-y-4">
      {result.emailed ? (
        <p className="text-sm text-fg-muted">We've emailed {result.email}. You can also send them the link yourself, on WhatsApp for example.</p>
      ) : (
        <Alert tone="warning">The email to {result.email} didn't go out. Send them this link yourself.</Alert>
      )}
      <Input label="Invitation link" readOnly value={result.link} onFocus={(e) => e.target.select()} hint="Works for 7 days, and only for their email address." data-cy="invite-link" />
      <div className="flex gap-2.5 *:flex-1">
        <Button variant="secondary" onClick={onDone} data-cy="invite-done">
          Done
        </Button>
        <Button onClick={() => void copy()} icon={<Copy className="size-4.5" aria-hidden />} data-cy="invite-copy">
          Copy link
        </Button>
      </div>
    </div>
  )
}

interface Props {
  open: boolean
  /** Set once an invitation has gone out, or been renewed. */
  result: Invited | null
  onInvited: (result: Invited) => void
  onClose: () => void
}
export function InviteDialog({ open, result, onInvited, onClose }: Props) {
  return (
    <Modal open={open || result !== null} onClose={onClose} title={result ? "Invitation ready" : "Invite someone"} description={result ? undefined : "They'll share this household's lists, stock and meals with you."} data-cy="invite-dialog">
      {result ? <InviteLink result={result} onDone={onClose} /> : <InviteForm onInvited={onInvited} />}
    </Modal>
  )
}
