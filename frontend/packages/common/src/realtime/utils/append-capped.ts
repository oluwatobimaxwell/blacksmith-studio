/** `items` plus `item`, keeping only the newest `limit`. */
export function appendCapped<T>(items: readonly T[], item: T, limit: number): T[] {
  const next = [...items, item]
  return next.length > limit ? next.slice(next.length - limit) : next
}
