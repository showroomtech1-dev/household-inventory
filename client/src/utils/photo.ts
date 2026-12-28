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

const open = (file: File): Promise<ImageBitmap> =>
  createImageBitmap(file).catch(() => {
    throw new Error("This kind of photo can't be opened here. Use a JPEG or PNG.")
  })

/** Re-encoding also drops the photo's location. */
async function toJpeg(bitmap: ImageBitmap, maxSide: number, quality: number): Promise<Blob> {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality))
  if (!blob) throw new Error("That photo couldn't be read")
  return blob
}

/** Shrinks a photo to what a model needs to read it, so it sends quickly on mobile data. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await open(file)
  try {
    return await toJpeg(bitmap, MAX_SIDE, 0.85)
  } finally {
    bitmap.close()
  }
}

/** A picture kept with a trip item or a cooking step: base64 JPEGs, one to look at and one small enough to load with the list. */
export interface Picture {
  data: string
  thumbnail: string
}
export const jpegSource = (base64: string): string => `data:image/jpeg;base64,${base64}`

export async function readPicture(file: File): Promise<Picture> {
  const bitmap = await open(file)
  try {
    const [full, small] = [await toJpeg(bitmap, 1000, 0.75), await toJpeg(bitmap, 160, 0.7)]
    return { data: await toBase64(full), thumbnail: await toBase64(small) }
  } finally {
    bitmap.close()
  }
}

export async function readPhoto(file: File): Promise<Photo> {
  const pdf = file.type === "application/pdf"
  if (pdf && file.size > MAX_PDF_BYTES) throw new Error("That PDF is over 4 MB. Take a photo of it instead.")
  const blob = pdf ? file : await shrink(file)
  return { id: crypto.randomUUID(), name: file.name, mimeType: blob.type, data: await toBase64(blob) }
}
