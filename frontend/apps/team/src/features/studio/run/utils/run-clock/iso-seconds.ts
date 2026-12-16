/** An ISO timestamp as seconds since the epoch. */
export function isoSeconds(iso: string): number {
  return Date.parse(iso) / 1000
}

/** Whole seconds from one ISO timestamp to another, never negative. */
export function secondsBetween(from: string, to: string): number {
  return Math.max(0, Math.round(isoSeconds(to) - isoSeconds(from)))
}
