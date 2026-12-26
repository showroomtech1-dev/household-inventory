import type { AppRole } from "../../config/permissions";

/** The slice of the signed-in person every service needs. `householdId` is the household being viewed (real or sample). */
export interface Actor {
  id: string;
  sessionId: string;
  email: string;
  fullName: string;
  householdId: string;
  homeHouseholdId: string;
  viewingSample: boolean;
  roles: AppRole[];
  timeZone: string;
}
