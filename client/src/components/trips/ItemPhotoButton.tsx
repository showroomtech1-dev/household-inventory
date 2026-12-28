import { useState } from "react"
import { useTripItemPhoto } from "../../hooks/useTrips"
import type { TripItem } from "../../types/trip.types"
import { PhotoButton } from "../shared/PhotoButton"

/** The small picture beside an item. */
export function ItemPhotoButton({ tripId, item, className }: { tripId: string; item: TripItem; className?: string }) {
  const [open, setOpen] = useState(false)
  const { data, error } = useTripItemPhoto(tripId, item, open)
  if (!item.photo) return null
  return (
    <PhotoButton
      thumbnail={item.photo.thumbnail}
      full={data?.data ?? null}
      error={error}
      title={item.name}
      description={item.description ?? undefined}
      label={`See the photo of ${item.name}`}
      open={open}
      onOpenChange={setOpen}
      className={className}
      data-cy="item-photo-open"
    />
  )
}
