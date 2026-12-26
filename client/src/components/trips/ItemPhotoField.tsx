import { Camera } from "lucide-react"
import { useEffect, useId, useRef, useState, type ChangeEvent } from "react"
import { errorMessage } from "../../utils/errors"
import { jpegSource, readItemPhoto, type ItemPhoto } from "../../utils/photo"
import { FormError } from "../shared/Alert"
import { Button } from "../shared/Button"

interface Props {
  /** Undefined while the saved photo is left alone. Null means no photo. */
  value: ItemPhoto | null | undefined
  /** The thumbnail of the photo the item already has. */
  saved?: string
  onChange: (photo: ItemPhoto | null) => void
  /** True while a photo is being shrunk. Hold saving until it is false, or the photo is left behind. */
  onBusy: (busy: boolean) => void
  className?: string
  "data-cy"?: string
}
/** Takes or chooses one picture of an item, and shrinks it before it is sent. */
export function ItemPhotoField({ value, saved, onChange, onBusy, className, ...rest }: Props) {
  const labelId = useId()
  const input = useRef<HTMLInputElement>(null)
  const [preparing, setPreparing] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  // Rows can move or go away while a photo is being prepared, so it goes to where this field is by then.
  const latest = useRef<Props["onChange"] | null>(null)
  useEffect(() => {
    latest.current = onChange
    return () => {
      latest.current = null
    }
  }, [onChange])
  const shown = value === undefined ? saved : value?.thumbnail
  const choose = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    setProblem(null)
    setPreparing(true)
    onBusy(true)
    try {
      const photo = await readItemPhoto(file)
      latest.current?.(photo)
    } catch (err) {
      setProblem(errorMessage(err))
    }
    setPreparing(false)
    onBusy(false)
  }
  return (
    <div role="group" aria-labelledby={labelId} className={className} {...rest}>
      <p id={labelId} className="mb-1.5 text-sm font-medium text-fg">
        Photo (optional)
      </p>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => void choose(e)} data-cy="item-photo-file" />
      <div className="flex flex-wrap items-center gap-2.5">
        {shown && <img src={jpegSource(shown)} alt="Chosen for this item" className="size-16 rounded-xl border border-line object-cover" />}
        <Button variant="secondary" size="sm" loading={preparing} onClick={() => input.current?.click()} icon={<Camera className="size-4" aria-hidden />} data-cy="item-photo-choose">
          {shown ? "Change photo" : "Add a photo"}
        </Button>
        {shown && (
          <Button variant="ghost" size="sm" disabled={preparing} onClick={() => onChange(null)} data-cy="item-photo-remove">
            Remove photo
          </Button>
        )}
      </div>
      <FormError message={problem} />
    </div>
  )
}
