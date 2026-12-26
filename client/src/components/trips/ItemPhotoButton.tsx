import { useState } from "react"
import { useTripItemPhoto } from "../../hooks/useTrips"
import type { TripItem } from "../../types/trip.types"
import { cn } from "../../utils/cn"
import { jpegSource } from "../../utils/photo"
import { FormError } from "../shared/Alert"
import { Modal } from "../shared/Modal"

/** The small picture beside an item. The full one is fetched only when it is opened, to save data. */
export function ItemPhotoButton({ tripId, item, className }: { tripId: string; item: TripItem; className?: string }) {
  const [open, setOpen] = useState(false)
  const { data, error } = useTripItemPhoto(tripId, item, open)
  if (!item.photo) return null
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`See the photo of ${item.name}`} className={cn("size-10 shrink-0 overflow-hidden rounded-xl border border-line", className)} data-cy="item-photo-open">
        <img src={jpegSource(item.photo.thumbnail)} alt="" className="size-full object-cover" />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={item.name} description={item.description ?? undefined} size="lg" data-cy="item-photo-dialog">
        <img src={jpegSource(data?.data ?? item.photo.thumbnail)} alt={item.name} className={cn("mx-auto max-h-[65dvh] w-full rounded-xl object-contain", !data && "opacity-70")} />
        <FormError message={error} />
      </Modal>
    </>
  )
}
