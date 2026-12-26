import { Camera, FileText, ImagePlus, Undo2, X } from "lucide-react"
import { useRef, useState, type ChangeEvent } from "react"
import { useReceiptDraft } from "../../hooks/useAi"
import type { ReceiptDraft } from "../../types/ai.types"
import { errorMessage } from "../../utils/errors"
import { formatMoney } from "../../utils/money"
import { MAX_PHOTOS, PHOTO_ACCEPT, readPhoto, type Photo } from "../../utils/photo"
import { Alert, FormError } from "../shared/Alert"
import { Button } from "../shared/Button"
import { AiDraftButton, AiError, MadeWith } from "./AiDraftButton"
import { AiPanel } from "./AiPanel"
import { Unclear } from "./Unclear"

function PhotoTile({ photo, onRemove }: { photo: Photo; onRemove: () => void }) {
  return (
    <li className="relative size-24 overflow-hidden rounded-xl border border-line bg-subtle">
      {photo.mimeType === "application/pdf" ? (
        <span className="flex h-full flex-col items-center justify-center gap-1 p-2 text-center text-[0.7rem] break-all text-fg-muted">
          <FileText className="size-6" aria-hidden />
          <span className="line-clamp-2">{photo.name}</span>
        </span>
      ) : (
        <img src={`data:${photo.mimeType};base64,${photo.data}`} alt={photo.name} className="size-full object-cover" />
      )}
      <button type="button" onClick={onRemove} aria-label={`Remove ${photo.name}`} className="absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-surface text-fg shadow-card" data-cy="receipt-remove-photo">
        <X className="size-4" aria-hidden />
      </button>
    </li>
  )
}

interface Props {
  currency: string
  onRead: (draft: ReceiptDraft) => void
  onUndo: () => void
}
/** Reads a till receipt or a handwritten list into the trip form. The photo itself isn't kept. */
export function ReceiptReader({ currency, onRead, onUndo }: Props) {
  const draft = useReceiptDraft()
  const input = useRef<HTMLInputElement>(null)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [problem, setProblem] = useState<string | null>(null)
  const [preparing, setPreparing] = useState(false)
  const [result, setResult] = useState<ReceiptDraft | null>(null)

  const choose = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])]
    e.target.value = ""
    if (!files.length) return
    const room = MAX_PHOTOS - photos.length
    setProblem(files.length > room ? `Only ${MAX_PHOTOS} photos fit in one go, so the rest were left out.` : null)
    setPreparing(true)
    for (const file of files.slice(0, room)) {
      try {
        const photo = await readPhoto(file)
        setPhotos((all) => [...all, photo])
      } catch (err) {
        setProblem(errorMessage(err))
      }
    }
    setPreparing(false)
  }
  const read = () =>
    draft.run(
      photos.map(({ mimeType, data }) => ({ mimeType, data })),
      {
        onSuccess: (d) => {
          setResult(d)
          setPhotos([])
          setProblem(null)
          onRead(d)
        },
      },
    )
  const undo = () => {
    onUndo()
    setResult(null)
  }
  const mismatch = result !== null && result.receiptTotal !== null && Math.abs(result.receiptTotal - result.itemsTotal) >= 1
  return (
    <AiPanel title="Read it from a photo" hint="A till receipt or a handwritten list with prices." className="mb-6" data-cy="receipt-reader">
      {result ? (
        <>
          <p role="status" className="text-sm font-medium text-fg">
            The trip below is filled in. Check each amount and price, then save.
          </p>
          {result.marketName && !result.marketId && <Alert>The shop looks like “{result.marketName}”. Choose it below, or add it as a new market.</Alert>}
          {mismatch && (
            <Alert tone="warning">
              The receipt says {formatMoney(result.receiptTotal!, currency)}, but the lines read add up to {formatMoney(result.itemsTotal, currency)}. Something may be missing or misread.
            </Alert>
          )}
          <Unclear lines={result.unclear} />
          <div className="flex flex-wrap gap-2.5">
            <Button variant="secondary" size="sm" onClick={() => setResult(null)} icon={<ImagePlus className="size-4" aria-hidden />} data-cy="receipt-another">
              Read another
            </Button>
            <Button variant="secondary" size="sm" onClick={undo} icon={<Undo2 className="size-4" aria-hidden />} data-cy="receipt-undo">
              Put back what I had
            </Button>
          </div>
          <MadeWith model={result.model} tokens={result.creditsCharged} />
        </>
      ) : (
        <>
          <input ref={input} type="file" accept={PHOTO_ACCEPT} multiple hidden onChange={(e) => void choose(e)} data-cy="receipt-file" />
          {photos.length > 0 && (
            <ul className="flex flex-wrap gap-3" aria-label="Photos to read">
              {photos.map((p) => (
                <PhotoTile key={p.id} photo={p} onRemove={() => setPhotos((all) => all.filter((x) => x.id !== p.id))} />
              ))}
            </ul>
          )}
          {photos.length < MAX_PHOTOS && (
            <Button variant="secondary" loading={preparing} disabled={draft.loading} onClick={() => input.current?.click()} icon={<Camera className="size-4.5" aria-hidden />} data-cy="receipt-choose">
              {photos.length ? "Add another photo" : "Take or choose a photo"}
            </Button>
          )}
          <FormError message={problem} />
          <AiDraftButton
            feature="receipt_draft"
            loading={draft.loading}
            disabled={!photos.length || preparing}
            onClick={read}
            invitation="AI can read a receipt for you, but it isn't set up yet. You can still type the trip in below."
            disclosure={(p) => `Sends the photo and the names of your markets and items to ${p}. HomeStock doesn't keep the photo.`}
            data-cy="receipt-read"
          >
            Read it
          </AiDraftButton>
          <AiError message={draft.error} error={draft.rawError} />
        </>
      )}
    </AiPanel>
  )
}
