/** The next row the keyboard lands on from `from`, a `step` up or down, stepping over disabled rows and staying put at
 *  either end. */
export function nextEnabledIndex(items: { isDisabled?: boolean }[], from: number, step: 1 | -1): number {
  for (let index = from + step; index >= 0 && index < items.length; index += step) {
    if (!items[index]!.isDisabled) return index
  }
  return from
}
