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
  .get("/trips/days/:date", authorise("trip.read"), validate(s.daySchema), C.day)
  .get("/trips/:id", authorise("trip.read"), validate(s.tripIdSchema), C.detail)
  .patch("/trips/:id", authorise("trip.manage"), validate(s.updateTripSchema), C.update)
  .post("/trips/:id/stock", authorise("trip.manage"), idempotent, validate(s.stockTripSchema), C.stock)
  .post("/trips/:id/items", authorise("trip.manage"), idempotent, validate(s.addTripItemSchema), C.addItem)
  .patch("/trips/:id/items/:itemId", authorise("trip.manage"), validate(s.correctTripItemSchema), C.correctItem)
  .get("/trips/:id/items/:itemId/photo", authorise("trip.read"), validate(s.tripItemSchema), C.photo)
  .put("/trips/:id/items/:itemId/photo", authorise("trip.manage"), validate(s.setPhotoSchema), C.setPhoto)
  .delete("/trips/:id/items/:itemId/photo", authorise("trip.manage"), validate(s.tripItemSchema), C.removePhoto)
  .put("/trips/:id/items/:itemId/review", authorise("trip.manage"), validate(s.reviewItemSchema), C.reviewItem)
  .delete("/trips/:id/items/:itemId/review", authorise("trip.manage"), validate(s.tripItemSchema), C.removeReview)
  .post("/trips/:id/services", authorise("trip.manage"), idempotent, validate(s.addServiceSchema), C.addService)
  .put("/trips/:id/services/:serviceId", authorise("trip.manage"), validate(s.updateServiceSchema), C.updateService)
  .delete("/trips/:id/services/:serviceId", authorise("trip.manage"), validate(s.serviceIdSchema), C.removeService);
