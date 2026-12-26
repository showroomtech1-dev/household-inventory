import { useQueryClient } from "@tanstack/react-query"
import { TripEndpoints, type TripFilters } from "../endpoints/trip.endpoints"
import { unwrap } from "../transport/http"
import type { AddTripItemInput, CorrectTripItemInput, CreateTripInput, DayReview, ItemReview, StockTripInput, TripItem, TripServiceInput, UpdateTripInput } from "../types/trip.types"
import { plural } from "../utils/labels"
import type { ItemPhoto } from "../utils/photo"
import type { ApiResponse } from "../types/api.types"
import { AFFECTS } from "./queryKeys"
import { useApiMutation, useApiQuery, usePaginatedQuery } from "./useApi"

export const useTrips = (filters: Omit<TripFilters, "page" | "limit">) => usePaginatedQuery(["trips", filters], (page) => TripEndpoints.fetchAll({ ...filters, page, limit: 20 }))
export const useTrip = (id: string) => useApiQuery(["trip", id], () => TripEndpoints.fetchById(id), { enabled: Boolean(id) })
export const useDayReview = (date: string) => useApiQuery(["trip-day", date], () => TripEndpoints.fetchDay(date), { enabled: Boolean(date) })
/** Saves one item's review on that day's page. Silent when it works, since the button shows it. */
export function useReviewItem(date: string) {
  const queryClient = useQueryClient()
  return useApiMutation((v: { tripId: string; itemId: string; review: ItemReview | null }) => TripEndpoints.setReview(v.tripId, v.itemId, v.review), {
    // Written in before the refresh, so the choice never flickers off and on.
    onSuccess: (_r, v) => queryClient.setQueryData<DayReview>(["trip-day", date], (day) => day && { ...day, items: day.items.map((i) => (i.id === v.itemId ? { ...i, review: v.review } : i)) }),
    invalidate: AFFECTS.review,
  })
}
/** Keyed by the photo, which gets a new id whenever it is replaced. */
export const useTripItemPhoto = (tripId: string, item: TripItem, open: boolean) => useApiQuery(["trip-photo", item.photo?.id], () => TripEndpoints.fetchPhoto(tripId, item.id), { enabled: open && item.photo !== null, staleTime: Infinity })

/** Photos go one at a time, after what they belong to is saved, so a weak signal can lose a photo but never the trip. Returns how many were lost. */
async function sendPhotos(tripId: string, photos: { itemId: string; photo: ItemPhoto | null }[]): Promise<number> {
  let lost = 0
  for (const { itemId, photo } of photos) if (photo) await TripEndpoints.setPhoto(tripId, itemId, photo).catch(() => lost++)
  return lost
}

/** `photos` lines up with `items`. */
export const useCreateTrip = () =>
  useApiMutation(
    async ({ photos, ...input }: CreateTripInput & { photos: (ItemPhoto | null)[] }) => {
      const res = await TripEndpoints.create(input)
      const { id, itemIds } = unwrap(res)
      return {
        ...res,
        data: {
          id,
          photosLost: await sendPhotos(
            id,
            itemIds.map((itemId, i) => ({ itemId, photo: photos[i] })),
          ),
        },
      }
    },
    { success: (r) => (r.photosLost ? `Trip saved, but ${plural(r.photosLost, "photo")} didn't send. Edit the item to try again.` : "Shopping trip saved"), invalidate: AFFECTS.trip },
  )

export function useTripActions(id: string) {
  const invalidate = AFFECTS.trip
  return {
    update: useApiMutation((v: UpdateTripInput) => TripEndpoints.update(id, v), { success: "Trip corrected", invalidate }),
    addItem: useApiMutation(
      async ({ photo, ...input }: AddTripItemInput & { photo: ItemPhoto | null }) => {
        const res = await TripEndpoints.addItem(id, input)
        return { ...res, data: { photosLost: await sendPhotos(id, [{ itemId: unwrap(res).id, photo }]) } }
      },
      { success: (r) => (r.photosLost ? "Item added, but the photo didn't send. Edit the item to try again." : "Item added"), invalidate },
    ),
    correctItem: useApiMutation(
      /** The photo goes first: if it fails nothing else has changed, and saving again is safe. Undefined leaves it alone. */
      async ({ itemId, input, photo }: { itemId: string; input: CorrectTripItemInput; photo?: ItemPhoto | null }) => {
        if (photo !== undefined) await TripEndpoints.setPhoto(id, itemId, photo)
        return TripEndpoints.correctItem(id, itemId, input)
      },
      { success: "Item corrected", invalidate },
    ),
    saveService: useApiMutation((v: { id?: string; input: TripServiceInput }): Promise<ApiResponse<unknown>> => (v.id ? TripEndpoints.updateService(id, v.id, v.input) : TripEndpoints.addService(id, v.input)), {
      success: (_r, v) => (v.id ? "Trip corrected" : "Added to the trip"),
      invalidate,
    }),
    removeService: useApiMutation((serviceId: string) => TripEndpoints.removeService(id, serviceId), { success: "Taken off this trip", invalidate }),
    removeItem: useApiMutation((itemId: string) => TripEndpoints.correctItem(id, itemId, { voided: true }), { success: "Taken off this trip", invalidate }),
    stock: useApiMutation((v: StockTripInput) => TripEndpoints.stock(id, v), { success: "Household stock updated", invalidate }),
  }
}
