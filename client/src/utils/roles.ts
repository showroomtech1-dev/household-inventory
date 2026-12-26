import type { HouseholdRole, InviteRole } from "../types/member.types"

/** Mirrors ROLE_NAMES in server/src/modules/accounts/domain/invitationEmail.ts. */
export const ROLE_LABELS: Record<HouseholdRole, string> = { owner: "Owner", manager: "Manager", helper: "Helper" }
export const ROLE_HINTS: Record<HouseholdRole, string> = {
  owner: "Everything, including inviting people and changing roles.",
  manager: "Runs lists, stock, meals, trips, markets and prices. Can't manage people or household settings.",
  helper: "Sees lists, stock and meals. Can add to a list, tick things off and mark items as finished. Can't delete anything or see trips, prices and reports.",
}
export const INVITE_ROLES: InviteRole[] = ["manager", "helper"]
export const roleOptions = <R extends HouseholdRole>(roles: R[]) => roles.map((value) => ({ value, label: ROLE_LABELS[value] }))
