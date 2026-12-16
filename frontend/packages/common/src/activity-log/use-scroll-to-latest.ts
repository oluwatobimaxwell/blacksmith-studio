import { useEffect, useRef } from 'react'

/**
 * Keeps a scrolling list pinned to its newest entry.
 *
 * The panel is a live log, and a log that fills past its box while
 * the reader watches the top of it is showing them the oldest thing
 * it knows. Pinned to the bottom, the newest line is the one on
 * screen — which is the only line anybody opens this for.
 *
 * `latest` (a count, or any cheap signature of the newest entry) rather
 * than the list itself, so a re-render that produced an equal array does
 * not scroll a reader who has deliberately scrolled back.
 */
export function useScrollToLatest(latest: number | string) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = ref.current
    if (node) node.scrollTop = node.scrollHeight
  }, [latest])

  return ref
}
