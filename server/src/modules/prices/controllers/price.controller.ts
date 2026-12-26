import type { Request, Response } from "express";
import { authUser, input } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { PriceService } from "../services/price.service";
import * as s from "../validators/price.schema";

export class PriceController {
  static async list(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.listPricesSchema);
    const result = await PriceService.Instance.list(authUser(req), query);
    res.json(ApiResponse.ok("Prices fetched", result.data, result.meta));
  }
  static async forItem(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.itemPricesSchema);
    res.json(ApiResponse.ok("Price history fetched", await PriceService.Instance.forItem(authUser(req), params.itemId)));
  }
}
