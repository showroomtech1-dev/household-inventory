import type { Request, Response } from "express";
import { authUser, input } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { InsightService } from "../services/insight.service";
import * as s from "../validators/insight.schema";

const insights = InsightService.Instance;

export class InsightController {
  static async suggestions(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.suggestionsSchema);
    res.json(ApiResponse.ok("Suggestions fetched", await insights.suggestions(authUser(req), query.listId)));
  }
  static async frequentIngredients(req: Request, res: Response): Promise<void> {
    res.json(ApiResponse.ok("Frequent ingredients fetched", await insights.frequentIngredients(authUser(req))));
  }
  static async report(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.reportSchema);
    res.json(ApiResponse.ok("Report ready", await insights.report(authUser(req), query)));
  }
}
