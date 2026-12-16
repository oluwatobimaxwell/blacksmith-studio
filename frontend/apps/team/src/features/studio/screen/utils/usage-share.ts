/** A part's share of a whole, as a percent from 0 to 100; 0 for an empty whole. */
export function usageShare(part: number, whole: number): number {
  return whole > 0 ? Math.min(100, (part / whole) * 100) : 0
}
