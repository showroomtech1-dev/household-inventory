import type { Request, Response } from "express";
import { authUser, input } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { AccountService } from "../services/account.service";
import * as s from "../validators/account.schema";

const account = AccountService.Instance;

export class AccountController {
  static async me(req: Request, res: Response): Promise<void> {
    res.json(ApiResponse.ok("Account fetched", await account.me(authUser(req))));
  }
  static async updateMe(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.updateMeSchema);
    res.json(ApiResponse.ok("Profile updated", await account.updateMe(authUser(req), body)));
  }
  static async updateHousehold(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.updateHouseholdSchema);
    res.json(ApiResponse.ok("Household updated", await account.updateHousehold(authUser(req), body)));
  }
  static async changePassword(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.changePasswordSchema);
    await account.changePassword(authUser(req), body.currentPassword, body.password);
    res.json(ApiResponse.ok("Password saved", null));
  }
}
