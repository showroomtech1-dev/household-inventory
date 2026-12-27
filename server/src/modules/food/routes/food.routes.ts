import { Router } from "express";
import { authorise } from "../../../shared/middleware/authorise.middleware";
import { idempotent } from "../../../shared/middleware/idempotency.middleware";
import { validate } from "../../../shared/middleware/validate.middleware";
import { FoodController as C } from "../controllers/food.controller";
import * as s from "../validators/food.schema";

export const foodRoutes = Router()
  .get("/cooked-food", authorise("food.read"), validate(s.listFoodSchema), C.list)
  .post("/cooked-food", authorise("food.record"), idempotent, validate(s.cookSchema), C.cook)
  .get("/meals/:id/uses", authorise("inventory.read"), validate(s.recipeSchema), C.recipe)
  .get("/cooked-food/:id", authorise("food.read"), validate(s.foodIdSchema), C.detail)
  .post("/cooked-food/:id/eat", authorise("food.record"), idempotent, validate(s.eatSchema), C.eat)
  .post("/cooked-food/:id/flag", authorise("food.record"), validate(s.flagFoodSchema), C.flag)
  .put("/cooked-food/:id", authorise("food.record"), validate(s.correctFoodSchema), C.correct)
  .delete("/cooked-food/:id", authorise("food.manage"), validate(s.foodIdSchema), C.remove);
