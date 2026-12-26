import type { PhotoInput } from "../types/ai.types"

const MAX_SIDE = 2000
const MAX_PDF_BYTES = 4 * 1024 * 1024
export const MAX_PHOTOS = 3
export const PHOTO_ACCEPT = "image/*,application/pdf"

export interface Photo extends PhotoInput {
  id: string
  name: string
}
const toBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "")
    reader.onerror = () => reject(new Error("That file couldn't be read"))
    reader.readAsDataURL(blob)
  })

/** Shrinks a photo to what a model needs to read it, so it sends quickly on mobile data. Re-encoding also drops its location. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("This kind of photo can't be opened here. Use a JPEG or PNG.")
  })
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85))
  if (!blob) throw new Error("That photo couldn't be read")
  return blob
}

export async function readPhoto(file: File): Promise<Photo> {
  const pdf = file.type === "application/pdf"
  if (pdf && file.size > MAX_PDF_BYTES) throw new Error("That PDF is over 4 MB. Take a photo of it instead.")
  const blob = pdf ? file : await shrink(file)
  return { id: crypto.randomUUID(), name: file.name, mimeType: blob.type, data: await toBase64(blob) }
}
