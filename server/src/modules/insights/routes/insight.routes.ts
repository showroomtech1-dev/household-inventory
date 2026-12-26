import { Router } from "express";
import { authorise } from "../../../shared/middleware/authorise.middleware";
import { validate } from "../../../shared/middleware/validate.middleware";
import { InsightController as C } from "../controllers/insight.controller";
import * as s from "../validators/insight.schema";

export const insightRoutes = Router()
  .get("/suggestions", authorise("insight.read"), validate(s.suggestionsSchema), C.suggestions)
  .get("/suggestions/ingredients", authorise("insight.read"), C.frequentIngredients)
  .get("/reports", authorise("insight.read"), validate(s.reportSchema), C.report);
