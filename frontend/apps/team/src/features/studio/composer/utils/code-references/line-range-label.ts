/** "L12", or "L12–18" for a run. */
export function lineRangeLabel(start: number, end: number): string {
  return start === end ? `L${start}` : `L${start}–${end}`
}
