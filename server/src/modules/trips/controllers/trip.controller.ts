import type { Request, Response } from "express";
import { authUser, input } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { TripService } from "../services/trip.service";
import { TripCorrectionService } from "../services/tripCorrection.service";
import { TripExtrasService } from "../services/tripExtras.service";
import { TripReviewService } from "../services/tripReview.service";
import * as s from "../validators/trip.schema";

const trips = TripService.Instance;
const extras = TripExtrasService.Instance;
const reviews = TripReviewService.Instance;

export class TripController {
  static async list(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.listTripsSchema);
    const result = await trips.list(authUser(req), query);
    res.json(ApiResponse.ok("Shopping history fetched", result.data, result.meta));
  }
  static async detail(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.tripIdSchema);
    res.json(ApiResponse.ok("Shopping trip fetched", await trips.detail(authUser(req), params.id)));
  }
  static async create(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.createTripSchema);
    res.status(201).json(ApiResponse.created("Shopping trip saved", await trips.create(authUser(req), body)));
  }
  static async completeList(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.completeListSchema);
    res.status(201).json(ApiResponse.created("Shopping trip saved", await trips.completeList(authUser(req), params.id, body)));
  }
  static async stock(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.stockTripSchema);
    res.json(ApiResponse.ok("Household stock updated", await trips.stock(authUser(req), params.id, body)));
  }
  static async update(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.updateTripSchema);
    await TripCorrectionService.Instance.updateTrip(authUser(req), params.id, body);
    res.json(ApiResponse.ok("Trip corrected", null));
  }
  static async addItem(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.addTripItemSchema);
    res.status(201).json(ApiResponse.created("Item added", await TripCorrectionService.Instance.addItem(authUser(req), params.id, body)));
  }
  static async correctItem(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.correctTripItemSchema);
    await TripCorrectionService.Instance.correctItem(authUser(req), params.id, params.itemId, body);
    res.json(ApiResponse.ok("Item corrected", null));
  }
  static async photo(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.tripItemSchema);
    res.json(ApiResponse.ok("Photo fetched", { data: await extras.photo(authUser(req), params.id, params.itemId) }));
  }
  static async setPhoto(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.setPhotoSchema);
    await extras.setPhoto(authUser(req), params.id, params.itemId, body);
    res.json(ApiResponse.ok("Photo saved", null));
  }
  static async removePhoto(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.tripItemSchema);
    await extras.setPhoto(authUser(req), params.id, params.itemId, null);
    res.json(ApiResponse.ok("Photo removed", null));
  }
  static async day(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.daySchema);
    res.json(ApiResponse.ok("Day's shopping fetched", await reviews.day(authUser(req), params.date)));
  }
  static async reviewItem(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.reviewItemSchema);
    await reviews.review(authUser(req), params.id, params.itemId, body);
    res.json(ApiResponse.ok("Review saved", null));
  }
  static async removeReview(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.tripItemSchema);
    await reviews.review(authUser(req), params.id, params.itemId, null);
    res.json(ApiResponse.ok("Review removed", null));
  }
  static async addService(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.addServiceSchema);
    res.status(201).json(ApiResponse.created("Added to the trip", await extras.addService(authUser(req), params.id, body)));
  }
  static async updateService(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.updateServiceSchema);
    await extras.updateService(authUser(req), params.id, params.serviceId, body);
    res.json(ApiResponse.ok("Trip corrected", null));
  }
  static async removeService(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.serviceIdSchema);
    await extras.removeService(authUser(req), params.id, params.serviceId);
    res.json(ApiResponse.ok("Taken off this trip", null));
  }
}
