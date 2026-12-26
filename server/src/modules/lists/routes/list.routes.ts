import { Router } from "express";
import { authorise } from "../../../shared/middleware/authorise.middleware";
import { idempotent } from "../../../shared/middleware/idempotency.middleware";
import { validate } from "../../../shared/middleware/validate.middleware";
import { ListController as C } from "../controllers/list.controller";
import * as s from "../validators/list.schema";

export const listRoutes = Router()
  .get("/shopping-lists", authorise("list.read"), validate(s.listListsSchema), C.list)
  .post("/shopping-lists", authorise("list.manage"), validate(s.createListSchema), C.create)
  .get("/shopping-lists/:id", authorise("list.read"), validate(s.listIdSchema), C.detail)
  .patch("/shopping-lists/:id", authorise("list.manage"), validate(s.updateListSchema), C.update)
  .delete("/shopping-lists/:id", authorise("list.manage"), validate(s.listIdSchema), C.remove)
  .post("/shopping-lists/:id/items", authorise("list.contribute"), idempotent, validate(s.addListItemsSchema), C.addItems)
  .patch("/shopping-lists/:id/items/:itemId", authorise("list.manage"), validate(s.updateListItemSchema), C.updateItem)
  .put("/shopping-lists/:id/items/:itemId/purchase", authorise("list.contribute"), validate(s.purchaseListItemSchema), C.purchaseItem)
  .delete("/shopping-lists/:id/items/:itemId", authorise("list.manage"), validate(s.listItemIdSchema), C.removeItem);
