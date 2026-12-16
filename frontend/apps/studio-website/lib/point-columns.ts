/** How many columns a row of points takes on a wide screen: up to three across, and four as two rows of two. */
export function pointColumns(count: number): number {
  return count === 4 ? 2 : Math.min(count, 3)
}
