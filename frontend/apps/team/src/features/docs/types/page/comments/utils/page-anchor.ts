/** The element a page thread is on, by its selector; null for a thread on the whole page, or an anchor a page cannot
 *  read. */
export function pageSelector(anchor: unknown): string | null {
  const selector = (anchor as { selector?: unknown } | null)?.selector
  return typeof selector === 'string' && selector ? selector : null
}
