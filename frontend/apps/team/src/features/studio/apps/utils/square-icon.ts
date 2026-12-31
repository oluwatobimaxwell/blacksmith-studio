/** The largest an app's icon is kept, in pixels: sharp at every size Studio draws it, and small to send. */
export const ICON_PIXELS = 512
/** The smallest picture an icon is made from. */
export const ICON_SMALLEST = 64
/** The largest picture an icon is made from, and the largest icon saved, in bytes: an icon is small. */
export const ICON_LARGEST_BYTES = 256 * 1024
/** The pictures an icon is made from, as a file picker takes them. */
export const ICON_ACCEPT = 'image/png,image/jpeg,image/webp'

/** A square picture made into an app's icon: a PNG, as the save sends it and as the drawer shows it. */
export interface SquareIcon {
  base64: string
  dataUrl: string
}

/** `bytes` as a person reads a file's size: in KB under a megabyte, else in MB. */
const sizeOf = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`

/** Why a file of `bytes` is too big to be an app's icon, or ''. */
export function iconBytesProblem(bytes: number): string {
  return bytes > ICON_LARGEST_BYTES
    ? `This picture is ${sizeOf(bytes)}: an icon must be at most ${sizeOf(ICON_LARGEST_BYTES)}.`
    : ''
}

/** Why a picture `width` by `height` cannot be an app's icon, or '': it must be square, and big enough to be sharp. */
export function iconSizeProblem(width: number, height: number): string {
  if (width !== height) return `This picture is ${width} × ${height}: the icon must be square.`
  if (width < ICON_SMALLEST) return `The icon needs a picture at least ${ICON_SMALLEST} pixels across.`
  return ''
}

/** `file` as an app's icon, a PNG at most `ICON_PIXELS` across and `ICON_LARGEST_BYTES`; or why it cannot be one. */
export async function squareIcon(file: File): Promise<SquareIcon | string> {
  if (!ICON_ACCEPT.split(',').includes(file.type)) return 'Pick a PNG, JPEG or WebP picture.'
  const tooBig = iconBytesProblem(file.size)
  if (tooBig) return tooBig
  let picture: ImageBitmap
  try {
    picture = await createImageBitmap(file)
  } catch {
    return 'That picture could not be read.'
  }
  const problem = iconSizeProblem(picture.width, picture.height)
  if (problem) {
    picture.close()
    return problem
  }
  const pixels = Math.min(picture.width, ICON_PIXELS)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = pixels
  canvas.getContext('2d')?.drawImage(picture, 0, 0, pixels, pixels)
  picture.close()
  const dataUrl = canvas.toDataURL('image/png')
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
  // As a PNG, a small photo can come out bigger than the file it was made from.
  const saved = Math.floor((base64.length * 3) / 4)
  return saved > ICON_LARGEST_BYTES
    ? `As a PNG this icon would be ${sizeOf(saved)}, more than ${sizeOf(ICON_LARGEST_BYTES)}: try a smaller picture.`
    : { base64, dataUrl }
}
