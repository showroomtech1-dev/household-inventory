import type { Request, Response } from "express";
import { authUser, input } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { MarketService } from "../services/market.service";
import * as s from "../validators/market.schema";

const markets = MarketService.Instance;

export class MarketController {
  static async list(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.listMarketsSchema);
    const result = await markets.list(authUser(req), query);
    res.json(ApiResponse.ok("Markets fetched", result.data, result.meta));
  }
  static async create(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.createMarketSchema);
    res.status(201).json(ApiResponse.created("Market added", await markets.create(authUser(req), body)));
  }
  static async update(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.updateMarketSchema);
    await markets.update(authUser(req), params.id, body);
    res.json(ApiResponse.ok("Market updated", null));
  }
  static async remove(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.marketIdSchema);
    await markets.remove(authUser(req), params.id);
    res.json(ApiResponse.ok("Market removed", null));
  }
}
