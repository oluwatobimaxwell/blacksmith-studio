/**
 * Whether this error is a tab running code that no longer exists.
 *
 * A deploy replaces every hashed asset. A tab that was open across
 * one is still holding the old `index.html`, so the moment it needs a
 * chunk it has not loaded yet — a lazily-imported route, most often —
 * it asks the server for a filename that has been gone since the
 * deploy, and the import rejects.
 *
 * There is nothing wrong with the app and nothing the reader did.
 * Reloading fixes it completely, which is the whole reason this is
 * worth telling apart from an ordinary crash: one is "we broke
 * something", the other is "you are one refresh behind".
 *
 * Matched on the message because that is all the browsers give us,
 * and each words it differently: Chrome fails to fetch, Firefox
 * errors while loading, Safari says the script failed. `ChunkLoadError`
 * is the bundler-thrown name some builds carry.
 */
const SIGNS = [
  'failed to fetch dynamically imported module',
  'error loading dynamically imported module',
  'importing a module script failed',
  'failed to load module script',
  'chunkloaderror',
]

export function isStaleBundleError(error: unknown): boolean {
  if (!error) return false
  const name = error instanceof Error ? error.name.toLowerCase() : ''
  if (name === 'chunkloaderror') return true
  const message = (error instanceof Error ? error.message : String(error)).toLowerCase()
  return SIGNS.some((sign) => message.includes(sign))
}
