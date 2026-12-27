import type { Request, Response } from "express";
import { authUser, input } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { InvitationService } from "../services/invitation.service";
import { MemberService } from "../services/member.service";
import { createHouseholdSchema } from "../validators/account.schema";
import * as s from "../validators/member.schema";

const members = MemberService.Instance;
const invitations = InvitationService.Instance;

export class MemberController {
  static async people(req: Request, res: Response): Promise<void> {
    res.json(ApiResponse.ok("Members fetched", await members.people(authUser(req))));
  }
  static async changeRole(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.changeRoleSchema);
    await members.changeRole(authUser(req), params.userId, body.role);
    res.json(ApiResponse.ok("Role changed", null));
  }
  static async remove(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.memberIdSchema);
    await members.remove(authUser(req), params.userId);
    res.json(ApiResponse.ok("Member removed", null));
  }
  static async leave(req: Request, res: Response): Promise<void> {
    res.json(ApiResponse.ok("You've left the household", await members.leave(authUser(req))));
  }
  static async mine(req: Request, res: Response): Promise<void> {
    res.json(ApiResponse.ok("Households fetched", await members.mine(authUser(req))));
  }
  static async create(req: Request, res: Response): Promise<void> {
    const { body } = input(req, createHouseholdSchema);
    res.status(201).json(ApiResponse.created("Household added", await members.addHousehold(authUser(req), body)));
  }
  static async switchTo(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.householdIdSchema);
    res.json(ApiResponse.ok("Household opened", await members.switchTo(authUser(req), params.id)));
  }
  static async deleteHousehold(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.householdIdSchema);
    res.json(ApiResponse.ok("Household deleted", await members.deleteHousehold(authUser(req), params.id)));
  }
  static async invite(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.inviteSchema);
    res.status(201).json(ApiResponse.created("Invitation ready", await invitations.invite(authUser(req), body)));
  }
  static async resend(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.invitationIdSchema);
    res.json(ApiResponse.ok("New invitation ready", await invitations.resend(authUser(req), params.id)));
  }
  static async cancel(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.invitationIdSchema);
    await invitations.cancel(authUser(req), params.id);
    res.json(ApiResponse.ok("Invitation cancelled", null));
  }
  static async preview(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.previewSchema);
    res.json(ApiResponse.ok("Invitation found", await invitations.preview(body.token)));
  }
  static async accept(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.invitationIdSchema);
    res.json(ApiResponse.ok("You've joined the household", await invitations.accept(authUser(req), params.id)));
  }
  static async decline(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.invitationIdSchema);
    await invitations.decline(authUser(req), params.id);
    res.json(ApiResponse.ok("Invitation declined", null));
  }
}
