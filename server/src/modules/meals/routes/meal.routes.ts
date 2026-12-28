import { Router } from "express";
import { authorise } from "../../../shared/middleware/authorise.middleware";
import { idempotent } from "../../../shared/middleware/idempotency.middleware";
import { validate } from "../../../shared/middleware/validate.middleware";
import { MealController as C } from "../controllers/meal.controller";
import * as s from "../validators/meal.schema";

export const mealRoutes = Router()
  .get("/meals", authorise("meal.read"), validate(s.listMealsSchema), C.list)
  .post("/meals", authorise("meal.manage"), validate(s.createMealSchema), C.create)
  .get("/meals/templates", authorise("meal.read"), C.templates)
  .post("/meals/templates", authorise("meal.manage"), validate(s.addTemplatesSchema), C.addTemplates)
  .post("/meals/plan", authorise("meal.read"), validate(s.planMealsSchema), C.plan)
  .post("/meals/generate", authorise("list.manage"), idempotent, validate(s.generateListSchema), C.generate)
  .get("/meals/:id", authorise("meal.read"), validate(s.mealIdSchema), C.detail)
  .put("/meals/:id", authorise("meal.manage"), validate(s.updateMealSchema), C.update)
  .patch("/meals/:id/favourite", authorise("meal.manage"), validate(s.favouriteMealSchema), C.setFavourite)
  .get("/meals/:id/steps/:stepId/photo", authorise("meal.read"), validate(s.mealStepSchema), C.stepPhoto)
  .put("/meals/:id/steps/:stepId/photo", authorise("meal.manage"), validate(s.setStepPhotoSchema), C.setStepPhoto)
  .delete("/meals/:id/steps/:stepId/photo", authorise("meal.manage"), validate(s.mealStepSchema), C.removeStepPhoto)
  .delete("/meals/:id", authorise("meal.manage"), validate(s.mealIdSchema), C.remove);
