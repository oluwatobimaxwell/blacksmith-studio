import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'

const PARAM = 'compose'

/** The composers a `new` command can ask a page to open on arrival. */
export type ComposeIntent = 'note' | 'doc' | 'channel'

/**
 * "Open your composer" carried in the URL.
 *
 * The palette is mounted above the routes, so it cannot reach into a
 * page's `useDisclosure` — and a create command that only drops you on
 * the right page has not created anything. A param crosses that gap
 * without either side importing the other, and it survives the
 * navigation the command performs.
 *
 * Spent on arrival, with `replace`, so the intent fires once: back
 * from a note should return to the list, not reopen the composer.
 */
export function useComposeIntent(intent: ComposeIntent, open: () => void): void {
  const [params, setParams] = useSearchParams()
  const isRequested = params.get(PARAM) === intent

  useEffect(() => {
    if (!isRequested) return
    open()
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete(PARAM)
        return next
      },
      { replace: true },
    )
  }, [isRequested, open, setParams])
}

/** The href a `new` command opens — the surface, plus the intent. */
export function composeHref(href: string, intent: ComposeIntent): string {
  return `${href}?${PARAM}=${intent}`
}
