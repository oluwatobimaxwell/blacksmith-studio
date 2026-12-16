import { useEffect, useRef, useState } from 'react'

/** How close to the bottom still counts as "following the tail". */
const SLACK_PX = 24

/**
 * Keeps a console pinned to its newest line, unless the reader has
 * scrolled up to read something.
 *
 * Being yanked back to the bottom by the next line is how a log
 * viewer becomes unusable, so scrolling away stops the follow and
 * scrolling back to the bottom resumes it.
 */
export function useConsoleScroll(lines: unknown) {
  const ref = useRef<HTMLDivElement | null>(null)
  const lastTop = useRef(0)
  const [isFollowing, setFollowing] = useState(true)

  useEffect(() => {
    const element = ref.current
    if (!element || !isFollowing) return
    element.scrollTop = element.scrollHeight
    // A list that draws only the rows in view learns its full height a frame later.
    const frame = requestAnimationFrame(() => {
      element.scrollTop = element.scrollHeight
    })
    return () => cancelAnimationFrame(frame)
  }, [lines, isFollowing])

  return {
    ref,
    /** Whether it follows the newest line: false once the reader scrolls up. */
    isFollowing,
    /** Back to the newest line, following again. */
    jumpToLatest: () => {
      const element = ref.current
      if (element) element.scrollTop = element.scrollHeight
      setFollowing(true)
    },
    onScroll: () => {
      const element = ref.current
      if (!element) return
      const distance = element.scrollHeight - element.scrollTop - element.clientHeight
      // Only the reader moving up stops the follow: lines measured after the jump grow the log under a reader who is
      // still at its foot, and that is no reason to stop.
      const movedUp = element.scrollTop < lastTop.current
      lastTop.current = element.scrollTop
      if (distance <= SLACK_PX) setFollowing(true)
      else if (movedUp) setFollowing(false)
    },
  }
}
