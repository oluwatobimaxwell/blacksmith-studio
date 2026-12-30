import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '@chakra-ui/react'
import { useLoopingIndex } from '@blacksmith/common/hooks'

/** How long each scene stays before the next takes over. */
export const SHOWCASE_DWELL_MS = 8000

/**
 * Which scene the panel shows, moving on by itself every few seconds.
 * It holds while the pointer or focus is on the panel, so a scene being
 * read stays put, and never moves by itself for someone who asked for
 * less motion: the arrows and dots still move it by hand.
 */
export function useShowcaseRotation(count: number) {
  const { index, next, prev, goTo } = useLoopingIndex(count)
  const [isHeld, setIsHeld] = useState(false)
  const prefersReducedMotion = usePrefersReducedMotion()
  const isPlaying = count > 1 && !isHeld && !prefersReducedMotion

  useEffect(() => {
    if (!isPlaying) return
    const timer = window.setTimeout(next, SHOWCASE_DWELL_MS)
    return () => window.clearTimeout(timer)
  }, [index, isPlaying, next])

  return {
    index,
    next,
    prev,
    goTo,
    isPlaying,
    hold: () => setIsHeld(true),
    release: () => setIsHeld(false),
  }
}
