import { useState } from 'react'

/** Which of a row's files is open in the viewer, if any, stepping round from the last back to the first. */
export function useAttachmentGallery(count: number) {
  const [index, setIndex] = useState<number | null>(null)
  const step = (by: number) => setIndex((at) => (at === null ? at : (at + by + count) % count))
  return {
    index,
    open: (at: number) => setIndex(at),
    close: () => setIndex(null),
    previous: () => step(-1),
    next: () => step(1),
  }
}
