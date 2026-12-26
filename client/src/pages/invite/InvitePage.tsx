import { useNavigate, useParams } from "react-router-dom"
import { AuthLayout } from "../../components/auth/AuthLayout"
import { Alert } from "../../components/shared/Alert"
import { Button, ButtonLink } from "../../components/shared/Button"
import { Card } from "../../components/shared/Display"
import { Spinner } from "../../components/shared/States"
import { useAuth } from "../../contexts/AuthContext"
import { useHouseholdMoves, useInvitation } from "../../hooks/useMembers"
import type { InvitationPreview } from "../../types/member.types"
import { ROLE_HINTS, ROLE_LABELS } from "../../utils/roles"

/** What to do next depends on who, if anyone, is signed in. Only the invited address can join. */
function Answer({ invitation, path }: { invitation: InvitationPreview; path: string }) {
  const { status, me, signOut } = useAuth()
  const navigate = useNavigate()
  const { accept, decline } = useHouseholdMoves()
  if (status === "signedOut") {
    const state = { from: path, email: invitation.email }
    return (
      <div className="space-y-3">
        <p className="text-sm text-fg-muted">
          Use <strong className="text-fg wrap-anywhere">{invitation.email}</strong> to join.
        </p>
        <ButtonLink to="/sign-up" state={state} className="w-full" data-cy="invite-sign-up">
          Create an account
        </ButtonLink>
        <ButtonLink to="/sign-in" state={state} variant="secondary" className="w-full" data-cy="invite-sign-in">
          I already have an account
        </ButtonLink>
      </div>
    )
  }
  if (!me) return <Spinner label="Checking your account" />
  if (me.email !== invitation.email)
    return (
      <div className="space-y-3">
        <Alert tone="warning">
          This invitation is for <strong className="wrap-anywhere">{invitation.email}</strong>. You're signed in as <strong className="wrap-anywhere">{me.email}</strong>.
        </Alert>
        <Button className="w-full" onClick={() => void signOut()} data-cy="invite-switch-account">
          Sign out and use the other account
        </Button>
        <ButtonLink to="/" variant="ghost" className="w-full">
          Go to my household
        </ButtonLink>
      </div>
    )
  return (
    <div className="space-y-3">
      <Button className="w-full" loading={accept.loading} onClick={() => accept.run(invitation.id)} data-cy="invite-accept">
        Join {invitation.householdName}
      </Button>
      <Button variant="ghost" className="w-full" loading={decline.loading} onClick={() => decline.run(invitation.id, { onSuccess: () => void navigate("/", { replace: true }) })} data-cy="invite-decline">
        Decline
      </Button>
      <p className="text-xs text-fg-muted">Your own household is kept as it is. You can switch between them in Settings.</p>
    </div>
  )
}

/** Where the emailed link lands, signed in or not. */
export default function InvitePage() {
  const { token = "" } = useParams()
  const { data: invitation, loading, error } = useInvitation(token)
  if (loading) return <Spinner label="Opening your invitation" />
  if (!invitation)
    return (
      <AuthLayout title="Invitation not available" subtitle={error}>
        <p className="mb-5 text-sm text-fg-muted">Ask the person who invited you for a new link.</p>
        <ButtonLink to="/" className="w-full">
          Go to HomeStock
        </ButtonLink>
      </AuthLayout>
    )
  return (
    <AuthLayout title="You're invited" subtitle={invitation.invitedBy ? `${invitation.invitedBy} wants to share a household with you.` : "Someone wants to share a household with you."}>
      <Card className="mb-5">
        <p className="font-display text-xl font-semibold break-words">{invitation.householdName}</p>
        <p className="mt-1 text-sm font-semibold text-link">You'll be a {ROLE_LABELS[invitation.role]}</p>
        <p className="mt-1 text-sm text-fg-muted">{ROLE_HINTS[invitation.role]}</p>
      </Card>
      <Answer invitation={invitation} path={`/invite/${token}`} />
    </AuthLayout>
  )
}
