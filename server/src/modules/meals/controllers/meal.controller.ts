import type { Request, Response } from "express";
import { authUser, input } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { MealService } from "../services/meal.service";
import * as s from "../validators/meal.schema";

const meals = MealService.Instance;

export class MealController {
  static async list(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.listMealsSchema);
    const result = await meals.list(authUser(req), query);
    res.json(ApiResponse.ok("Meals fetched", result.data, result.meta));
  }
  static async detail(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.mealIdSchema);
    res.json(ApiResponse.ok("Meal fetched", await meals.detail(authUser(req), params.id)));
  }
  static async create(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.createMealSchema);
    res.status(201).json(ApiResponse.created("Meal saved", await meals.create(authUser(req), body)));
  }
  static async update(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.updateMealSchema);
    res.json(ApiResponse.ok("Meal updated", await meals.update(authUser(req), params.id, body)));
  }
  static async setFavourite(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.favouriteMealSchema);
    await meals.setFavourite(authUser(req), params.id, body.isFavourite);
    res.json(ApiResponse.ok(body.isFavourite ? "Added to favourites" : "Removed from favourites", null));
  }
  static async stepPhoto(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.mealStepSchema);
    res.json(ApiResponse.ok("Photo fetched", { data: await meals.stepPhoto(authUser(req), params.id, params.stepId) }));
  }
  static async setStepPhoto(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.setStepPhotoSchema);
    await meals.setStepPhoto(authUser(req), params.id, params.stepId, body);
    res.json(ApiResponse.ok("Photo saved", null));
  }
  static async removeStepPhoto(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.mealStepSchema);
    await meals.setStepPhoto(authUser(req), params.id, params.stepId, null);
    res.json(ApiResponse.ok("Photo removed", null));
  }
  static async remove(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.mealIdSchema);
    await meals.remove(authUser(req), params.id);
    res.json(ApiResponse.ok("Meal removed", null));
  }
  static async templates(req: Request, res: Response): Promise<void> {
    res.json(ApiResponse.ok("Starter meals fetched", await meals.templates(authUser(req))));
  }
  static async addTemplates(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.addTemplatesSchema);
    res.status(201).json(ApiResponse.created("Meals added", await meals.addTemplates(authUser(req), body.keys)));
  }
  static async plan(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.planMealsSchema);
    res.json(ApiResponse.ok("Plan ready", await meals.plan(authUser(req), body.meals)));
  }
  static async generate(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.generateListSchema);
    res.json(ApiResponse.ok("Shopping list ready", await meals.generate(authUser(req), body)));
  }
}
