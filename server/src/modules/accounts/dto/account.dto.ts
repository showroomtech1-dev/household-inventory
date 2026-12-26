import type { HouseholdRole, Permission } from "../../../config/permissions";

export interface UserRecord {
  id: string;
  householdId: string;
  sampleHouseholdId: string | null;
  viewingSample: boolean;
  email: string;
  fullName: string;
  googleId: string | null;
  avatarUrl: string | null;
  emailVerifiedAt: Date | null;
  timeZone: string;
  staleListDays: number;
  status: string;
  passwordHash?: string | null;
}

export interface MeDTO {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  timeZone: string;
  staleListDays: number;
  hasPassword: boolean;
  viewingSample: boolean;
  hasSample: boolean;
  /** In the household being viewed. */
  role: HouseholdRole;
  /** What that role allows, so the app can hide the rest. The server still checks every request. */
  permissions: Permission[];
  /** Runs HomeStock: may manage the shared AI keys and tokens. */
  isAdmin: boolean;
  household: { id: string; name: string; currency: string };
}

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
}

export const CODE_PURPOSES = ["verify_email", "reset_password"] as const;
export type CodePurpose = (typeof CODE_PURPOSES)[number];
