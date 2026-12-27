import { idempotent, wrapCall } from "../transport/http"
import type { Id } from "../types/api.types"
import type { Me } from "../types/auth.types"
import type { HouseholdRole, InvitationPreview, Invited, InviteRole, MyHouseholds, People } from "../types/member.types"

export const MemberEndpoints = {
  people: () => wrapCall<People>("GET", "/household/members"),
  changeRole: (userId: Id, role: HouseholdRole) => wrapCall("PATCH", `/household/members/${userId}`, { role }),
  remove: (userId: Id) => wrapCall("DELETE", `/household/members/${userId}`),
  leave: () => wrapCall<Me>("POST", "/household/leave"),
  mine: () => wrapCall<MyHouseholds>("GET", "/account/households"),
  /** Opens it too, so the answer is the account inside the new household. */
  create: (payload: { name: string; currency: string }) => wrapCall<Me>("POST", "/account/households", payload, idempotent()),
  open: (id: Id) => wrapCall<Me>("POST", `/account/households/${id}/open`),
  /** Answers with the account in whichever household is open afterwards. */
  deleteHousehold: (id: Id) => wrapCall<Me>("DELETE", `/account/households/${id}`),
}

export const InvitationEndpoints = {
  invite: (payload: { email: string; role: InviteRole }) => wrapCall<Invited>("POST", "/household/invitations", payload),
  resend: (id: Id) => wrapCall<Invited>("POST", `/household/invitations/${id}/resend`),
  cancel: (id: Id) => wrapCall("DELETE", `/household/invitations/${id}`),
  /** The token goes in the body so it stays out of request logs. */
  preview: (token: string) => wrapCall<InvitationPreview>("POST", "/invitations/preview", { token }),
  accept: (id: Id) => wrapCall<Me>("POST", `/invitations/${id}/accept`),
  decline: (id: Id) => wrapCall("POST", `/invitations/${id}/decline`),
}
