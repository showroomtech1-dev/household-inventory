import type { Request, Response } from "express";
import { authUser, input } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { ListItemService } from "../services/listItem.service";
import { ListService } from "../services/list.service";
import * as s from "../validators/list.schema";

const lists = ListService.Instance;
const items = ListItemService.Instance;

export class ListController {
  static async list(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.listListsSchema);
    const result = await lists.list(authUser(req), query);
    res.json(ApiResponse.ok("Shopping lists fetched", result.data, result.meta));
  }
  static async detail(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.listIdSchema);
    res.json(ApiResponse.ok("Shopping list fetched", await lists.detail(authUser(req), params.id)));
  }
  static async create(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.createListSchema);
    res.status(201).json(ApiResponse.created("Shopping list created", await lists.create(authUser(req), body)));
  }
  static async update(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.updateListSchema);
    await lists.update(authUser(req), params.id, body);
    res.json(ApiResponse.ok("Shopping list updated", null));
  }
  static async remove(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.listIdSchema);
    await lists.remove(authUser(req), params.id);
    res.json(ApiResponse.ok("Shopping list deleted", null));
  }
  static async addItems(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.addListItemsSchema);
    res.status(201).json(ApiResponse.created("Shopping list updated", await items.add(authUser(req), params.id, body.items)));
  }
  static async updateItem(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.updateListItemSchema);
    await items.update(authUser(req), params.id, params.itemId, body);
    res.json(ApiResponse.ok("Item updated", null));
  }
  static async purchaseItem(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.purchaseListItemSchema);
    await items.purchase(authUser(req), params.id, params.itemId, body);
    res.json(ApiResponse.ok(body.purchased ? "Marked as purchased" : "Back on the list", null));
  }
  static async removeItem(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.listItemIdSchema);
    await items.remove(authUser(req), params.id, params.itemId);
    res.json(ApiResponse.ok("Item removed", null));
  }
}
