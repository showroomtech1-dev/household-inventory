import type { Request, Response } from "express";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { HealthService } from "../services/health.service";

export class HealthController {
  static async check(_req: Request, res: Response): Promise<void> {
    const status = await HealthService.Instance.check();
    if (status.database.ok) res.json(ApiResponse.ok("Healthy", status));
    else res.status(503).json(ApiResponse.error("Database unavailable", 503));
  }
}
