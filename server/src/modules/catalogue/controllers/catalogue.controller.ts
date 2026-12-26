import type { Request, Response } from "express";
import { authUser, input } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { CatalogueService } from "../services/catalogue.service";
import * as s from "../validators/catalogue.schema";

const catalogue = CatalogueService.Instance;

export class CatalogueController {
  static async listItems(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.listItemsSchema);
    const result = await catalogue.search(authUser(req), query);
    res.json(ApiResponse.ok("Items fetched", result.data, result.meta));
  }
  static async updateItem(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.updateItemSchema);
    await catalogue.updateItem(authUser(req), params.id, body);
    res.json(ApiResponse.ok("Item updated", null));
  }
  static async listCategories(req: Request, res: Response): Promise<void> {
    res.json(ApiResponse.ok("Categories fetched", await catalogue.listCategories(authUser(req))));
  }
  static async createCategory(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.createCategorySchema);
    res.status(201).json(ApiResponse.created("Category added", await catalogue.createCategory(authUser(req), body.name)));
  }
  static async renameCategory(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.updateCategorySchema);
    await catalogue.renameCategory(authUser(req), params.id, body.name);
    res.json(ApiResponse.ok("Category renamed", null));
  }
  static async removeCategory(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.categoryIdSchema);
    await catalogue.removeCategory(authUser(req), params.id);
    res.json(ApiResponse.ok("Category removed", null));
  }
}
