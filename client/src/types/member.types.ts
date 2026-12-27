import type { Id, ISODateTime } from "./api.types"

export type HouseholdRole = "owner" | "manager" | "helper"
export type InviteRole = Exclude<HouseholdRole, "owner">
/** Mirrors the backend PERMISSIONS a household role can hold. */
export type Permission =
  | "household.manage"
  | "member.manage"
  | "catalogue.manage"
  | "market.manage"
  | "meal.manage"
  | "food.record"
  | "food.manage"
  | "list.contribute"
  | "list.manage"
  | "inventory.flag"
  | "inventory.manage"
  | "trip.read"
  | "trip.manage"
  | "price.read"
  | "report.read"

export interface Member {
  userId: Id
  fullName: string
  avatarUrl: string | null
  /** Hidden from everyone but owners and the person themselves. */
  email: string | null
  role: HouseholdRole
  joinedAt: ISODateTime
}
export interface SentInvitation {
  id: Id
  email: string
  role: InviteRole
  expiresAt: ISODateTime
  expired: boolean
}
export interface People {
  members: Member[]
  invitations: SentInvitation[]
}
export interface Invited {
  email: string
  link: string
  emailed: boolean
}
export interface MyHousehold {
  id: Id
  name: string
  role: HouseholdRole
  /** Everyone in it, you included. */
  people: number
  current: boolean
}
export interface ReceivedInvitation {
  id: Id
  householdName: string
  invitedBy: string | null
  role: InviteRole
  expiresAt: ISODateTime
}
export interface MyHouseholds {
  households: MyHousehold[]
  invitations: ReceivedInvitation[]
}
export interface InvitationPreview extends ReceivedInvitation {
  email: string
}
