import { cn } from "../../utils/cn"
import { jpegSource } from "../../utils/photo"
import { FormError } from "./Alert"
import { Modal } from "./Modal"

interface Props {
  thumbnail: string
  /** Null until it has been fetched. */
  full: string | null
  error: string | null
  title: string
  description?: string
  /** What the button says to a screen reader. */
  label: string
  open: boolean
  onOpenChange: (open: boolean) => void
  className?: string
  "data-cy"?: string
}
/** A small picture that opens to its full size. The full one is fetched only then, to save data. */
export function PhotoButton({ thumbnail, full, error, title, description, label, open, onOpenChange, className, ...rest }: Props) {
  return (
    <>
      <button type="button" onClick={() => onOpenChange(true)} aria-label={label} className={cn("size-10 shrink-0 overflow-hidden rounded-xl border border-line", className)} {...rest}>
        <img src={jpegSource(thumbnail)} alt="" className="size-full object-cover" />
      </button>
      <Modal open={open} onClose={() => onOpenChange(false)} title={title} description={description} size="lg" data-cy="photo-dialog">
        <img src={jpegSource(full ?? thumbnail)} alt={title} className={cn("mx-auto max-h-[65dvh] w-full rounded-xl object-contain", !full && "opacity-70")} />
        <FormError message={error} />
      </Modal>
    </>
  )
}
