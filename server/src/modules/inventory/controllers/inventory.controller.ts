import type { Request, Response } from "express";
import { authUser, input } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { InventoryService } from "../services/inventory.service";
import * as s from "../validators/inventory.schema";

const inventory = InventoryService.Instance;

export class InventoryController {
  static async list(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.listInventorySchema);
    const result = await inventory.list(authUser(req), query);
    res.json(ApiResponse.ok("Household stock fetched", result.data, result.meta));
  }
  static async summary(req: Request, res: Response): Promise<void> {
    res.json(ApiResponse.ok("Stock summary fetched", await inventory.summary(authUser(req))));
  }
  static async detail(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.inventoryIdSchema);
    res.json(ApiResponse.ok("Household item fetched", await inventory.detail(authUser(req), params.id)));
  }
  static async history(req: Request, res: Response): Promise<void> {
    const { params, query } = input(req, s.inventoryHistorySchema);
    const result = await inventory.transactions(authUser(req), params.id, query);
    res.json(ApiResponse.ok("Stock history fetched", result.data, result.meta));
  }
  static async add(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.addInventorySchema);
    res.status(201).json(ApiResponse.created("Household item added", await inventory.add(authUser(req), body)));
  }
  static async update(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.updateInventorySchema);
    res.json(ApiResponse.ok("Household item updated", await inventory.update(authUser(req), params.id, body)));
  }
  static async adjust(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.adjustInventorySchema);
    res.json(ApiResponse.ok("Stock updated", await inventory.adjust(authUser(req), params.id, body)));
  }
  static async flag(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.flagInventorySchema);
    res.json(ApiResponse.ok(body.status === "finished" ? "Marked as finished" : "Marked as running low", await inventory.flag(authUser(req), params.id, body.status)));
  }
  static async remove(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.inventoryIdSchema);
    await inventory.remove(authUser(req), params.id);
    res.json(ApiResponse.ok("Removed from household stock", null));
  }
}
