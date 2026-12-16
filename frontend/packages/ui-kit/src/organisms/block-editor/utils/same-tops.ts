/** Whether two sets of places are the same, so a change that moved nothing re-renders nothing. */
export function sameTops(a: Map<string, number>, b: Map<string, number>): boolean {
  if (a.size !== b.size) return false
  for (const [key, top] of a) if (b.get(key) !== top) return false
  return true
}
