import type { HouseholdRole } from "../../../config/permissions";

/** Nobody is invited straight in as an owner: an owner promotes them once they have joined. */
export const INVITE_ROLES = ["manager", "helper"] as const satisfies readonly HouseholdRole[];
export type InviteRole = (typeof INVITE_ROLES)[number];

export interface MemberDTO {
  userId: string;
  fullName: string;
  avatarUrl: string | null;
  /** Only shown to owners, and to the person themselves. */
  email: string | null;
  role: HouseholdRole;
  joinedAt: Date;
}
export interface SentInvitationDTO {
  id: string;
  email: string;
  role: InviteRole;
  expiresAt: Date;
  expired: boolean;
}
export interface PeopleDTO {
  members: MemberDTO[];
  /** Empty for anyone who can't manage members. */
  invitations: SentInvitationDTO[];
}
/** The link can be shared by hand, so an email that doesn't arrive isn't the end of it. */
export interface InvitedDTO {
  email: string;
  link: string;
  emailed: boolean;
}
export interface MyHouseholdDTO {
  id: string;
  name: string;
  role: HouseholdRole;
  /** Everyone in it, this person included. */
  people: number;
  current: boolean;
}
export interface ReceivedInvitationDTO {
  id: string;
  householdName: string;
  invitedBy: string | null;
  role: InviteRole;
  expiresAt: Date;
}
export interface MyHouseholdsDTO {
  households: MyHouseholdDTO[];
  invitations: ReceivedInvitationDTO[];
}
/** What the link shows before anyone signs in. */
export interface InvitationPreviewDTO extends ReceivedInvitationDTO {
  email: string;
}
