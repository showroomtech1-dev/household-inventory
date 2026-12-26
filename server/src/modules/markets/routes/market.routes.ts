import { Router } from "express";
import { authorise } from "../../../shared/middleware/authorise.middleware";
import { validate } from "../../../shared/middleware/validate.middleware";
import { MarketController as C } from "../controllers/market.controller";
import * as s from "../validators/market.schema";

export const marketRoutes = Router()
  .get("/markets", authorise("market.read"), validate(s.listMarketsSchema), C.list)
  .post("/markets", authorise("market.manage"), validate(s.createMarketSchema), C.create)
  .patch("/markets/:id", authorise("market.manage"), validate(s.updateMarketSchema), C.update)
  .delete("/markets/:id", authorise("market.manage"), validate(s.marketIdSchema), C.remove);
