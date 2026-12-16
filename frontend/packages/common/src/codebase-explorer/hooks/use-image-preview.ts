import { useState, type SyntheticEvent } from 'react'

/** An image on view: its size once it loads, and whether it is shown at its own size or fitted to the pane. */
export function useImagePreview() {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)
  const [isActualSize, setActualSize] = useState(false)
  return {
    size,
    isActualSize,
    toggleSize: () => setActualSize((was) => !was),
    onLoad: (e: SyntheticEvent<HTMLImageElement>) =>
      setSize({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight }),
  }
}
