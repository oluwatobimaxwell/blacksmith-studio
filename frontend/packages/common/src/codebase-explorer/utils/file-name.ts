/**
 * Pulling a file's name and extension apart, in one place.
 *
 * Two things key off this — which highlighter a file gets and which
 * icon it gets — and they have to agree. A `Dockerfile.dev` that is
 * bash to one and unknown to the other is the kind of drift nobody
 * notices until the icons look wrong.
 */

/** The last segment, lowercased. */
export function fileNameOf(path: string): string {
  return (path.split('/').pop() ?? '').toLowerCase()
}

/** Everything before the first dot — `Dockerfile` out of
 *  `Dockerfile.dev`, and `.env` out of `.env.local`. */
export function baseNameOf(path: string): string {
  const name = fileNameOf(path)
  // A leading dot belongs to the name rather than starting an
  // extension: `.env.local` is an env file, not a `local` one.
  if (name.startsWith('.')) {
    const rest = name.slice(1).split('.')[0] ?? ''
    return `.${rest}`
  }
  return name.split('.')[0] ?? ''
}

/** The last extension, without its dot, or `''` for a file that has
 *  none. A dotfile has no extension by this reckoning. */
export function extensionOf(path: string): string {
  const name = fileNameOf(path)
  const withoutLeadingDot = name.startsWith('.') ? name.slice(1) : name
  const parts = withoutLeadingDot.split('.')
  return parts.length > 1 ? (parts.pop() ?? '') : ''
}
