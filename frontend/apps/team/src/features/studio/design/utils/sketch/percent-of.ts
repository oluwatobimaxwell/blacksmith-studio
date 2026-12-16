/** A position in an image's pixels as a share of its side, for placing something over the image at any size. */
export function percentOf(value: number, side: number): string {
  return `${(value / side) * 100}%`
}
