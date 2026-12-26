import { Router } from "express";
import { authorise } from "../../../shared/middleware/authorise.middleware";
import { validate } from "../../../shared/middleware/validate.middleware";
import { PriceController as C } from "../controllers/price.controller";
import * as s from "../validators/price.schema";

export const priceRoutes = Router().get("/prices", authorise("price.read"), validate(s.listPricesSchema), C.list).get("/prices/:itemId", authorise("price.read"), validate(s.itemPricesSchema), C.forItem);
