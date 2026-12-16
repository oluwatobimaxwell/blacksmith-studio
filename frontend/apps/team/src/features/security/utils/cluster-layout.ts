/** How far apart the dots of a cluster sit, in pixels, and how many are drawn before the rest are counted. */
const SPACING = 9
export const MOST_DOTS = 30

/** Where each dot of a cluster of `count` sits from its centre, in pixels: a sunflower spiral, the first at the
 *  centre, packing them evenly however many there are. */
export function clusterOffsets(count: number): { x: number; y: number }[] {
  const golden = Math.PI * (3 - Math.sqrt(5))
  return Array.from({ length: Math.min(count, MOST_DOTS) }, (_, index) => ({
    x: Math.cos(index * golden) * SPACING * Math.sqrt(index),
    y: Math.sin(index * golden) * SPACING * Math.sqrt(index),
  }))
}

/** The halo round a cluster of `count`, in pixels across, wide enough to hold its outermost dot. */
export function clusterSize(count: number): number {
  return 2 * (SPACING * Math.sqrt(Math.min(count, MOST_DOTS) - 1) + 8)
}
