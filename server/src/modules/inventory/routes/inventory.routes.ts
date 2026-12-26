import { Router } from "express";
import { authorise } from "../../../shared/middleware/authorise.middleware";
import { validate } from "../../../shared/middleware/validate.middleware";
import { InventoryController as C } from "../controllers/inventory.controller";
import * as s from "../validators/inventory.schema";

export const inventoryRoutes = Router()
  .get("/inventory", authorise("inventory.read"), validate(s.listInventorySchema), C.list)
  .get("/inventory/summary", authorise("inventory.read"), C.summary)
  .post("/inventory", authorise("inventory.manage"), validate(s.addInventorySchema), C.add)
  .get("/inventory/:id", authorise("inventory.read"), validate(s.inventoryIdSchema), C.detail)
  .get("/inventory/:id/history", authorise("inventory.read"), validate(s.inventoryHistorySchema), C.history)
  .put("/inventory/:id", authorise("inventory.manage"), validate(s.updateInventorySchema), C.update)
  .post("/inventory/:id/adjust", authorise("inventory.manage"), validate(s.adjustInventorySchema), C.adjust)
  .post("/inventory/:id/status", authorise("inventory.manage"), validate(s.flagInventorySchema), C.flag)
  .delete("/inventory/:id", authorise("inventory.manage"), validate(s.inventoryIdSchema), C.remove);
