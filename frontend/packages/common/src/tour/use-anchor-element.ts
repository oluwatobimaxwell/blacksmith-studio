import { useEffect, useState } from 'react'
import { findAnchor } from './anchor'

/** How long to keep looking before deciding the element is not
 *  coming. Long enough for a route change and a list to land, short
 *  enough that a missing anchor does not hold a tour up. */
const GIVE_UP_AFTER_MS = 2500

export type AnchorSearch =
  { state: 'looking'; element: null } | { state: 'found'; element: HTMLElement } | { state: 'missing'; element: null }

/** What every answer about a different element collapses to. */
const LOOKING: AnchorSearch = { state: 'looking', element: null }

/**
 * The element a step points at, once it exists.
 *
 * Three answers rather than two, because "not yet" and "not at all"
 * ask different things of the caller: one waits, the other moves on.
 * A step is looked for across a route change, a query settling and a
 * list rendering — all of which land after the step becomes current —
 * and given up on rather than waited for forever.
 *
 * Found elements are scrolled into view, because a tour that points
 * at something below the fold is pointing at nothing.
 *
 * The answer always belongs to the id being asked about. State set
 * from an effect lags its argument by one render, and a caller acting
 * on a `missing` left over from the previous step skips two cards
 * instead of one — so the lag is collapsed back to `looking` here
 * rather than guarded against at each call site.
 */
export function useAnchorElement(anchorId: string | null, isEnabled = true): AnchorSearch {
  const [answer, setAnswer] = useState<{
    search: AnchorSearch
    forId: string | null
  }>({ search: LOOKING, forId: null })

  useEffect(() => {
    if (!anchorId || !isEnabled) {
      setAnswer({ search: LOOKING, forId: null })
      return
    }

    let frame = 0
    let isCancelled = false
    const startedAt = Date.now()

    const look = () => {
      if (isCancelled) return
      const element = findAnchor(anchorId)
      if (element) {
        element.scrollIntoView({ block: 'center', behavior: 'smooth' })
        setAnswer({ search: { state: 'found', element }, forId: anchorId })
        return
      }
      if (Date.now() - startedAt > GIVE_UP_AFTER_MS) {
        setAnswer({
          search: { state: 'missing', element: null },
          forId: anchorId,
        })
        return
      }
      frame = requestAnimationFrame(look)
    }

    setAnswer({ search: LOOKING, forId: anchorId })
    look()

    return () => {
      isCancelled = true
      cancelAnimationFrame(frame)
    }
  }, [anchorId, isEnabled])

  return answer.forId === anchorId ? answer.search : LOOKING
}
