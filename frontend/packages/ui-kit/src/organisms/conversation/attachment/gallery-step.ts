/** Where an open file sits in the row it was opened from, and the ways to the ones beside it. */
export interface GalleryStep {
  /** "3 of 5". */
  label: string
  onPrevious: () => void
  onNext: () => void
}
