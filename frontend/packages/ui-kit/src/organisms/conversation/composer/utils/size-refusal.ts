import { formatBytes } from '../../attachment/utils'

interface SizeCaps {
  maxFileSize?: number
  maxImageSize?: number
}

/** Why a file is too big to attach, or null when it fits. */
export function sizeRefusal(file: File, { maxFileSize, maxImageSize }: SizeCaps): string | null {
  if (maxImageSize !== undefined && file.type.startsWith('image/') && file.size > maxImageSize) {
    return `${file.name} is larger than ${formatBytes(maxImageSize)}. Send a smaller picture, or a cropped one.`
  }
  if (maxFileSize !== undefined && file.size > maxFileSize) {
    return `${file.name} is larger than ${formatBytes(maxFileSize)}.`
  }
  return null
}
