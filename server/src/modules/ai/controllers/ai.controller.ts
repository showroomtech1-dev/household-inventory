import type { Request, Response } from "express";
import { authUser, input } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { AiService } from "../services/ai.service";
import { AiCreditService } from "../services/aiCredit.service";
import { AiUsageService } from "../services/aiUsage.service";
import { DraftService } from "../services/draft.service";
import * as s from "../validators/ai.schema";

const ai = AiService.Instance;
const drafts = DraftService.Instance;
const credits = AiCreditService.Instance;
const usage = AiUsageService.Instance;

export class AiController {
  static async status(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.statusSchema);
    res.json(ApiResponse.ok("AI status fetched", await ai.status(authUser(req), query.feature)));
  }
  static async mealDraft(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.mealDraftSchema);
    res.json(ApiResponse.ok("Draft ready", await drafts.meal(authUser(req), body)));
  }
  static async listDraft(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.listDraftSchema);
    res.json(ApiResponse.ok("Draft ready", await drafts.list(authUser(req), body)));
  }
  static async unitHint(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.unitHintSchema);
    res.json(ApiResponse.ok("Suggestions ready", await drafts.unitHint(authUser(req), body)));
  }
  static async receiptDraft(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.receiptDraftSchema);
    res.json(ApiResponse.ok("Draft ready", await drafts.receipt(authUser(req), body)));
  }
  static async creditHistory(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.historySchema);
    const result = await credits.history(authUser(req), query);
    res.json(ApiResponse.ok("Token history fetched", result.data, result.meta));
  }
  static async clearCreditHistory(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.clearHistorySchema);
    res.json(ApiResponse.ok(query.dryRun ? "Counted" : "History cleared", await credits.clearHistory(authUser(req), query.dryRun)));
  }
  static async creditSummary(req: Request, res: Response): Promise<void> {
    res.json(ApiResponse.ok("Token summary fetched", await credits.summary(authUser(req))));
  }
  static async creditAccounts(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.listAccountsSchema);
    const result = await credits.accounts(authUser(req), query);
    res.json(ApiResponse.ok("People fetched", result.data, result.meta));
  }
  static async setMetering(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.meteringSchema);
    await credits.setMetered(authUser(req), body.metered);
    res.json(ApiResponse.ok(body.metered ? "Tokens are now counted" : "Tokens are no longer counted", null));
  }
  static async grant(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.grantSchema);
    res.json(ApiResponse.ok("Tokens updated", await credits.grant(authUser(req), body)));
  }
  static async usageReport(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.usageReportSchema);
    res.json(ApiResponse.ok("AI usage fetched", await usage.report(authUser(req), query.days)));
  }
}
