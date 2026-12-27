import type { Request, Response } from "express";
import { authUser, input } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { FoodService } from "../services/food.service";
import * as s from "../validators/food.schema";

const food = FoodService.Instance;

export class FoodController {
  static async list(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.listFoodSchema);
    const result = await food.list(authUser(req), query);
    res.json(ApiResponse.ok("Cooked food fetched", result.data, result.meta));
  }
  static async detail(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.foodIdSchema);
    res.json(ApiResponse.ok("Cooked food fetched", await food.detail(authUser(req), params.id)));
  }
  static async recipe(req: Request, res: Response): Promise<void> {
    const { params, query } = input(req, s.recipeSchema);
    res.json(ApiResponse.ok("Ingredients checked", await food.recipe(authUser(req), params.id, query.portions)));
  }
  static async cook(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.cookSchema);
    res.status(201).json(ApiResponse.created("Cooked food saved", await food.cook(authUser(req), body)));
  }
  static async eat(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.eatSchema);
    res.json(ApiResponse.ok("Portions updated", await food.eat(authUser(req), params.id, body.portions)));
  }
  static async flag(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.flagFoodSchema);
    await food.flag(authUser(req), params.id, body.status);
    res.json(ApiResponse.ok("Cooked food updated", null));
  }
  static async correct(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.correctFoodSchema);
    await food.correct(authUser(req), params.id, body);
    res.json(ApiResponse.ok("Cooked food corrected", null));
  }
  static async remove(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.foodIdSchema);
    await food.remove(authUser(req), params.id);
    res.json(ApiResponse.ok("Cooked food removed", null));
  }
}
