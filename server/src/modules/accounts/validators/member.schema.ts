import { z } from "zod";
import { HOUSEHOLD_ROLES } from "../../../config/permissions";
import { idParams } from "../../../shared/utils/zod";
import { INVITE_ROLES } from "../dto/member.dto";
import { email } from "./account.schema";

export const inviteSchema = z.object({ body: z.object({ email, role: z.enum(INVITE_ROLES, { message: "Choose a role" }) }) });
export const invitationIdSchema = z.object({ params: idParams("id") });
/** Sent in the body, never the address, so it can't end up in a request log. */
export const previewSchema = z.object({ body: z.object({ token: z.string().trim().min(20).max(100) }) });
export const memberIdSchema = z.object({ params: idParams("userId") });
export const changeRoleSchema = z.object({ params: idParams("userId"), body: z.object({ role: z.enum(HOUSEHOLD_ROLES, { message: "Choose a role" }) }) });
export const householdIdSchema = z.object({ params: idParams("id") });

export type InviteInput = z.infer<typeof inviteSchema>["body"];
