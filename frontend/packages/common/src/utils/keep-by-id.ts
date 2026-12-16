/** Whether two items read the same, by their serialised form. */
export function sameJson<T>(a: T, b: T): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b)
}

/**
 * `next` with every item that reads the same as the one with its key in
 * `prev` swapped for that one, so memoised rows drawing it can skip. Answers
 * `prev` itself when nothing changed, order included.
 */
export function keepById<T>(
  prev: readonly T[] | null | undefined,
  next: readonly T[],
  keyOf: (item: T) => string,
  isSame: (a: T, b: T) => boolean = sameJson,
): readonly T[] {
  if (!prev) return next
  const before = new Map(prev.map((item) => [keyOf(item), item]))
  let changed = prev.length !== next.length
  const kept = next.map((item, index) => {
    const old = before.get(keyOf(item))
    const same = old !== undefined && isSame(old, item)
    if (!same || prev[index] !== old) changed = true
    return same ? old : item
  })
  return changed ? kept : prev
}
