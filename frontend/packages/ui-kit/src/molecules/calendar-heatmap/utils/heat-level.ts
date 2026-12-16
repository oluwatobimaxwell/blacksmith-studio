export type HeatLevel = 0 | 1 | 2 | 3 | 4

/** How dark a day is: one step per item, four and above the darkest. */
export function heatLevel(count: number): HeatLevel {
  return Math.max(0, Math.min(4, Math.floor(count))) as HeatLevel
}
