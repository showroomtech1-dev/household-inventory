import type { Request, Response } from "express";
import { authUser } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { DashboardService } from "../services/dashboard.service";

export class DashboardController {
  static async overview(req: Request, res: Response): Promise<void> {
    res.json(ApiResponse.ok("Dashboard fetched", await DashboardService.Instance.overview(authUser(req))));
  }
}
