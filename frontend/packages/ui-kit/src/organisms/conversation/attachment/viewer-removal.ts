/** A way to take the open file off what it was opened from, offered in the viewer beside its close. */
export interface ViewerRemoval {
  onRemove: () => void
  /** While a removal is under way. */
  isRemoving?: boolean
}
