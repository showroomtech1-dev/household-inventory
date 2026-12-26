import { idempotent, wrapCall } from "../transport/http"
import type { ListParams } from "../types/api.types"
import type { AddTripItemInput, CorrectTripItemInput, CreateTripInput, StockTripInput, Trip, TripListItem, UpdateTripInput } from "../types/trip.types"

export interface TripFilters extends ListParams {
  marketId?: string
  from?: string
  to?: string
}
export const TripEndpoints = {
  fetchAll: (params: TripFilters) => wrapCall<TripListItem[]>("GET", "/trips", params),
  fetchById: (id: string) => wrapCall<Trip>("GET", `/trips/${id}`),
  create: (payload: CreateTripInput) => wrapCall<{ id: string }>("POST", "/trips", payload, idempotent()),
  update: (id: string, payload: UpdateTripInput) => wrapCall("PATCH", `/trips/${id}`, payload),
  /** Moves confirmed items into household stock. */
  stock: (id: string, payload: StockTripInput) => wrapCall<unknown>("POST", `/trips/${id}/stock`, payload, idempotent()),
  addItem: (id: string, payload: AddTripItemInput) => wrapCall<{ id: string }>("POST", `/trips/${id}/items`, payload, idempotent()),
  correctItem: (id: string, itemId: string, payload: CorrectTripItemInput) => wrapCall("PATCH", `/trips/${id}/items/${itemId}`, payload),
}
