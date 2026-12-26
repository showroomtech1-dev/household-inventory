import type { Request, Response } from "express";
import { authUser } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { SampleService } from "../services/sample.service";

export class SampleController {
  static async enter(req: Request, res: Response): Promise<void> {
    res.json(ApiResponse.ok("You're viewing sample data", await SampleService.Instance.enter(authUser(req))));
  }
  static async exit(req: Request, res: Response): Promise<void> {
    res.json(ApiResponse.ok("Back in your own household", await SampleService.Instance.exit(authUser(req))));
  }
  static async remove(req: Request, res: Response): Promise<void> {
    res.json(ApiResponse.ok("Sample data deleted", await SampleService.Instance.remove(authUser(req))));
  }
}
