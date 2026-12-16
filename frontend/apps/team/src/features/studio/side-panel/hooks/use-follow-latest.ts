import { useEffect, useLayoutEffect, useRef } from 'react'

/** How far above the bottom still counts as reading the end, for a trackpad's slack. */
const NEAR_BOTTOM_PX = 24

/**
 * Keeps a scrolling log on its newest line while the reader is at its end,
 * and leaves it where they put it once they scroll up to read something, until
 * they come back down.
 *
 * `content` is the log itself, not its length: output kept to its last few
 * thousand characters stops growing while its lines still change.
 */
export function useFollowLatest(content: string) {
  const ref = useRef<HTMLDivElement>(null)
  const isFollowing = useRef(true)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const onScroll = () => {
      isFollowing.current = node.scrollHeight - node.scrollTop - node.clientHeight <= NEAR_BOTTOM_PX
    }
    node.addEventListener('scroll', onScroll, { passive: true })
    return () => node.removeEventListener('scroll', onScroll)
  }, [])

  useLayoutEffect(() => {
    const node = ref.current
    if (node && isFollowing.current) node.scrollTop = node.scrollHeight
  }, [content])

  return ref
}
