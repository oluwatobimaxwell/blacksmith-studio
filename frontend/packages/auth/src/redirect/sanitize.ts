export const REDIRECT_PARAM = 'redirectTo'

/**
 * Returns the path verbatim if it's a safe same-origin path, otherwise undefined.
 * Rejects anything that could be used as an open-redirect oracle:
 *  - non-string / empty
 *  - missing leading slash
 *  - protocol-relative ("//evil.com")
 *  - backslash variants ("/\\evil.com")
 *  - whitespace (incl. newlines)
 */
export function sanitizeRedirectPath(path: string | null | undefined): string | undefined {
  if (typeof path !== 'string' || path.length === 0) return undefined
  if (!path.startsWith('/')) return undefined
  if (path.startsWith('//') || path.startsWith('/\\')) return undefined
  if (/\s/.test(path)) return undefined
  return path
}
