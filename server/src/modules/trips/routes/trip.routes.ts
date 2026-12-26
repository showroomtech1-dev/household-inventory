import { Router } from "express";
import { authorise } from "../../../shared/middleware/authorise.middleware";
import { idempotent } from "../../../shared/middleware/idempotency.middleware";
import { validate } from "../../../shared/middleware/validate.middleware";
import { TripController as C } from "../controllers/trip.controller";
import * as s from "../validators/trip.schema";

export const tripRoutes = Router()
  .post("/shopping-lists/:id/complete", authorise("trip.manage"), idempotent, validate(s.completeListSchema), C.completeList)
  .get("/trips", authorise("trip.read"), validate(s.listTripsSchema), C.list)
  .post("/trips", authorise("trip.manage"), idempotent, validate(s.createTripSchema), C.create)
  .get("/trips/:id", authorise("trip.read"), validate(s.tripIdSchema), C.detail)
  .patch("/trips/:id", authorise("trip.manage"), validate(s.updateTripSchema), C.update)
  .post("/trips/:id/stock", authorise("trip.manage"), idempotent, validate(s.stockTripSchema), C.stock)
  .post("/trips/:id/items", authorise("trip.manage"), idempotent, validate(s.addTripItemSchema), C.addItem)
  .patch("/trips/:id/items/:itemId", authorise("trip.manage"), validate(s.correctTripItemSchema), C.correctItem);
