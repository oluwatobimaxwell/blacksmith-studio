/** What a store kept the old way, one local-storage key an id, to carry into it once: each key matching `pattern`
 *  (its first group the id) read by `read` and taken out. Looked for only until the store has kept something under
 *  `storeKey`, so a page load after that reads nothing. */
export function takeLegacyKeys<T>(
  storeKey: string,
  pattern: RegExp,
  read: (raw: string) => T | null,
): Record<string, T> {
  const taken: Record<string, T> = {}
  try {
    if (window.localStorage.getItem(storeKey) !== null) return taken
    Object.keys(window.localStorage).forEach((key) => {
      const id = key.match(pattern)?.[1]
      if (!id || key === storeKey) return
      const value = read(window.localStorage.getItem(key) ?? '')
      if (value !== null) taken[id] = value
      window.localStorage.removeItem(key)
    })
  } catch {
    // Unreadable storage leaves nothing to carry over.
  }
  return taken
}
