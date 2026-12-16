/** How far a heading's row is set in for its level in the map's list. */
export function docMapIndent(level: number): string {
  return `${Math.max(0, Math.min(level, 3) - 1) * 12}px`
}

/** How long a heading's dash is in the map's rail: shorter for deeper headings. */
export function docMapDashWidth(level: number): string {
  return `${[14, 10, 7][Math.min(level, 3) - 1] ?? 7}px`
}
