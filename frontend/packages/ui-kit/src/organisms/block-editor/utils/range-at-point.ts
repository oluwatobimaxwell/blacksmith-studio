/** Which of `ranges` holds the point under (x, y) in the page; null when none does. */
export function rangeAtPoint<K>(ranges: Map<K, Range>, x: number, y: number): K | null {
  const caret = document.caretRangeFromPoint?.(x, y)
  if (!caret) return null
  for (const [key, range] of ranges) {
    if (range.isPointInRange(caret.startContainer, caret.startOffset)) return key
  }
  return null
}
