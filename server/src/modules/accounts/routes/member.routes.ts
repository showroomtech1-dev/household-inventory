import { Router } from "express";
import { authorise } from "../../../shared/middleware/authorise.middleware";
import { inviteLookupRateLimiter, inviteRateLimiter } from "../../../shared/middleware/rateLimiter.middleware";
import { idempotent } from "../../../shared/middleware/idempotency.middleware";
import { validate } from "../../../shared/middleware/validate.middleware";
import { MemberController as C } from "../controllers/member.controller";
import { createHouseholdSchema } from "../validators/account.schema";
import * as s from "../validators/member.schema";

/** Public: someone opens the link before they have an account. */
export const publicInvitationRoutes = Router().post("/invitations/preview", inviteLookupRateLimiter, validate(s.previewSchema), C.preview);

export const memberRoutes = Router()
  .get("/household/members", authorise("member.read"), C.people)
  .patch("/household/members/:userId", authorise("member.manage"), validate(s.changeRoleSchema), C.changeRole)
  .delete("/household/members/:userId", authorise("member.manage"), validate(s.memberIdSchema), C.remove)
  .post("/household/invitations", authorise("member.manage"), inviteRateLimiter, validate(s.inviteSchema), C.invite)
  .post("/household/invitations/:id/resend", authorise("member.manage"), inviteRateLimiter, validate(s.invitationIdSchema), C.resend)
  .delete("/household/invitations/:id", authorise("member.manage"), validate(s.invitationIdSchema), C.cancel)
  .post("/household/leave", authorise("account.manage"), C.leave)
  .get("/account/households", authorise("account.manage"), C.mine)
  .post("/account/households", authorise("account.manage"), idempotent, validate(createHouseholdSchema), C.create)
  .post("/account/households/:id/open", authorise("account.manage"), validate(s.householdIdSchema), C.switchTo)
  // Whether they own it is checked on the household itself: it may not be the one that's open.
  .delete("/account/households/:id", authorise("account.manage"), validate(s.householdIdSchema), C.deleteHousehold)
  .post("/invitations/:id/accept", authorise("account.manage"), validate(s.invitationIdSchema), C.accept)
  .post("/invitations/:id/decline", authorise("account.manage"), validate(s.invitationIdSchema), C.decline);
