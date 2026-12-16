import { useCallback, useState } from 'react'

/** A place in a short run that wraps at both ends: on from the last goes back to the first, and back from the first
 *  goes round to the last. For a carousel that keeps playing. */
export function useLoopingIndex(count: number) {
  const [index, setIndex] = useState(0)
  const next = useCallback(() => setIndex((at) => (at + 1) % count), [count])
  const prev = useCallback(() => setIndex((at) => (at - 1 + count) % count), [count])
  return { index: Math.min(index, Math.max(0, count - 1)), next, prev, goTo: setIndex }
}
