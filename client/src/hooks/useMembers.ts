import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { InvitationEndpoints, MemberEndpoints } from "../endpoints/member.endpoints"
import type { Id } from "../types/api.types"
import type { Me } from "../types/auth.types"
import type { HouseholdRole, MyHousehold } from "../types/member.types"
import { AFFECTS } from "./queryKeys"
import { useApiMutation, useApiQuery } from "./useApi"

export const usePeople = (enabled = true) => useApiQuery(["members"], MemberEndpoints.people, { enabled })
export const useMyHouseholds = () => useApiQuery(["households"], MemberEndpoints.mine)
export const useInvitation = (token: string) => useApiQuery(["invitation", token], () => InvitationEndpoints.preview(token), { staleTime: 60_000 })

export function useMemberActions() {
  const invalidate = AFFECTS.member
  return {
    changeRole: useApiMutation((v: { userId: Id; role: HouseholdRole }) => MemberEndpoints.changeRole(v.userId, v.role), { success: "Role changed", invalidate: [...invalidate, ["me"]] }),
    remove: useApiMutation(MemberEndpoints.remove, { success: "Taken out of the household", invalidate }),
    /** The dialog shows its own result, since the link is only given once. */
    invite: useApiMutation(InvitationEndpoints.invite, { silentError: true, invalidate }),
    resend: useApiMutation(InvitationEndpoints.resend, { invalidate }),
    cancel: useApiMutation(InvitationEndpoints.cancel, { success: "Invitation cancelled", invalidate }),
  }
}

/** Moving between households. Everything on screen belongs to one of them, so setMe clears the rest. */
export function useHouseholdMoves() {
  const { me: now, setMe } = useAuth()
  const navigate = useNavigate()
  const go = (me: Me) => {
    void navigate("/")
    setMe(me)
  }
  const moved = (verb: string) => (me: Me) => `${verb} ${me.household.name}`
  return {
    create: useApiMutation(MemberEndpoints.create, { success: moved("Now in"), onSuccess: go }),
    open: useApiMutation(MemberEndpoints.open, { success: moved("Now in"), onSuccess: go }),
    leave: useApiMutation(MemberEndpoints.leave, { success: moved("You've left. Now in"), onSuccess: go }),
    /** Deleting one that isn't open leaves you where you are. */
    remove: useApiMutation((h: MyHousehold) => MemberEndpoints.deleteHousehold(h.id), {
      success: (me, h) => (me.household.id === now?.household.id ? `${h.name} deleted` : `${h.name} deleted. ${me.household.name === h.name ? "Another household is open now" : `Now in ${me.household.name}`}`),
      onSuccess: (me) => me.household.id !== now?.household.id && go(me),
      invalidate: [["households"]],
    }),
    accept: useApiMutation(InvitationEndpoints.accept, { success: moved("Welcome to"), onSuccess: go }),
    decline: useApiMutation(InvitationEndpoints.decline, { success: "Invitation declined", invalidate: [["households"]] }),
  }
}
