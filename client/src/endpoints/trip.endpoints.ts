import { idempotent, wrapCall } from "../transport/http"
import type { ListParams } from "../types/api.types"
import type { AddTripItemInput, CorrectTripItemInput, CreateTripInput, DayReview, ItemReview, StockTripInput, Trip, TripListItem, TripServiceInput, UpdateTripInput } from "../types/trip.types"
import type { ItemPhoto } from "../utils/photo"

export interface TripFilters extends ListParams {
  marketId?: string
  from?: string
  to?: string
}
/** A photo is bigger than anything else sent here, and market signal is slow. */
const PHOTO_WAIT = { timeout: 60_000 }
export const TripEndpoints = {
  fetchAll: (params: TripFilters) => wrapCall<TripListItem[]>("GET", "/trips", params),
  fetchById: (id: string) => wrapCall<Trip>("GET", `/trips/${id}`),
  fetchDay: (date: string) => wrapCall<DayReview>("GET", `/trips/days/${date}`),
  /** `itemIds` lines up with the items sent. */
  create: (payload: CreateTripInput) => wrapCall<{ id: string; itemIds: string[] }>("POST", "/trips", payload, idempotent()),
  update: (id: string, payload: UpdateTripInput) => wrapCall("PATCH", `/trips/${id}`, payload),
  /** Moves confirmed items into household stock. */
  stock: (id: string, payload: StockTripInput) => wrapCall<unknown>("POST", `/trips/${id}/stock`, payload, idempotent()),
  addItem: (id: string, payload: AddTripItemInput) => wrapCall<{ id: string }>("POST", `/trips/${id}/items`, payload, idempotent()),
  correctItem: (id: string, itemId: string, payload: CorrectTripItemInput) => wrapCall("PATCH", `/trips/${id}/items/${itemId}`, payload),
  fetchPhoto: (id: string, itemId: string) => wrapCall<{ data: string }>("GET", `/trips/${id}/items/${itemId}/photo`, undefined, PHOTO_WAIT),
  /** Null takes the photo off. */
  setPhoto: (id: string, itemId: string, photo: ItemPhoto | null) => (photo ? wrapCall("PUT", `/trips/${id}/items/${itemId}/photo`, photo, PHOTO_WAIT) : wrapCall("DELETE", `/trips/${id}/items/${itemId}/photo`)),
  /** Null takes the review off. */
  setReview: (id: string, itemId: string, review: ItemReview | null) => (review ? wrapCall<unknown>("PUT", `/trips/${id}/items/${itemId}/review`, review) : wrapCall<unknown>("DELETE", `/trips/${id}/items/${itemId}/review`)),
  addService: (id: string, payload: TripServiceInput) => wrapCall<{ id: string }>("POST", `/trips/${id}/services`, payload, idempotent()),
  updateService: (id: string, serviceId: string, payload: TripServiceInput) => wrapCall<unknown>("PUT", `/trips/${id}/services/${serviceId}`, payload),
  removeService: (id: string, serviceId: string) => wrapCall("DELETE", `/trips/${id}/services/${serviceId}`),
}
