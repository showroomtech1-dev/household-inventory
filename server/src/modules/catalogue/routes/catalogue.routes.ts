import { Router } from "express";
import { authorise } from "../../../shared/middleware/authorise.middleware";
import { validate } from "../../../shared/middleware/validate.middleware";
import { CatalogueController as C } from "../controllers/catalogue.controller";
import * as s from "../validators/catalogue.schema";

export const catalogueRoutes = Router()
  .get("/items", authorise("catalogue.read"), validate(s.listItemsSchema), C.listItems)
  .patch("/items/:id", authorise("catalogue.manage"), validate(s.updateItemSchema), C.updateItem)
  .get("/categories", authorise("catalogue.read"), C.listCategories)
  .post("/categories", authorise("catalogue.manage"), validate(s.createCategorySchema), C.createCategory)
  .patch("/categories/:id", authorise("catalogue.manage"), validate(s.updateCategorySchema), C.renameCategory)
  .delete("/categories/:id", authorise("catalogue.manage"), validate(s.categoryIdSchema), C.removeCategory);
