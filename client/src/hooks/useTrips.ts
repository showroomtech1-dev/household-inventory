import { TripEndpoints, type TripFilters } from "../endpoints/trip.endpoints"
import type { AddTripItemInput, CorrectTripItemInput, CreateTripInput, StockTripInput, UpdateTripInput } from "../types/trip.types"
import { AFFECTS } from "./queryKeys"
import { useApiMutation, useApiQuery, usePaginatedQuery } from "./useApi"

export const useTrips = (filters: Omit<TripFilters, "page" | "limit">) => usePaginatedQuery(["trips", filters], (page) => TripEndpoints.fetchAll({ ...filters, page, limit: 20 }))
export const useTrip = (id: string) => useApiQuery(["trip", id], () => TripEndpoints.fetchById(id), { enabled: Boolean(id) })
export const useCreateTrip = () => useApiMutation((v: CreateTripInput) => TripEndpoints.create(v), { success: "Shopping trip saved", invalidate: AFFECTS.trip })

export function useTripActions(id: string) {
  const invalidate = AFFECTS.trip
  return {
    update: useApiMutation((v: UpdateTripInput) => TripEndpoints.update(id, v), { success: "Trip corrected", invalidate }),
    addItem: useApiMutation((v: AddTripItemInput) => TripEndpoints.addItem(id, v), { success: "Item added", invalidate }),
    correctItem: useApiMutation((v: { itemId: string; input: CorrectTripItemInput }) => TripEndpoints.correctItem(id, v.itemId, v.input), { success: "Item corrected", invalidate }),
    removeItem: useApiMutation((itemId: string) => TripEndpoints.correctItem(id, itemId, { voided: true }), { success: "Taken off this trip", invalidate }),
    stock: useApiMutation((v: StockTripInput) => TripEndpoints.stock(id, v), { success: "Household stock updated", invalidate }),
  }
}
