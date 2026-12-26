import type { Trip } from "../types/trip.types"

/** What was done to an item at the market, such as "Grinding". Empty when nothing was. */
export const workDoneOn = (trip: Trip, tripItemId: string): string => [...new Set(trip.services.filter((s) => s.tripItemIds.includes(tripItemId)).map((s) => s.name))].join(", ")
