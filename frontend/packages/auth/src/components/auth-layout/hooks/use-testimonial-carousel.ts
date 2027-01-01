import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '@chakra-ui/react'
import { useLoopingIndex } from '@blacksmith/common/hooks'
import type { AuthTestimonial } from '../../auth-quote'

/** How long each customer's words stay before the next. */
const TESTIMONIAL_MS = 8000

/** The app's testimonials in turn, from a random one, each for `TESTIMONIAL_MS`: held while someone points at them,
 *  and never moving on by itself for someone who asked for less motion. */
export function useTestimonialCarousel(testimonials: readonly AuthTestimonial[] = []) {
  const count = testimonials.length
  const [start] = useState(() => Math.floor(Math.random() * Math.max(count, 1)))
  const { index, next, goTo } = useLoopingIndex(count)
  const [isHeld, setHeld] = useState(false)
  const isStill = usePrefersReducedMotion()
  const moves = count > 1 && !isHeld && !isStill

  useEffect(() => {
    if (!moves) return undefined
    const timer = window.setTimeout(next, TESTIMONIAL_MS)
    return () => window.clearTimeout(timer)
  }, [moves, index, next])

  const shown = count > 0 ? (index + start) % count : 0
  return {
    shown,
    count,
    progressMs: moves ? TESTIMONIAL_MS : undefined,
    goTo: (at: number) => goTo((at - start + count) % count),
    hold: () => setHeld(true),
    release: () => setHeld(false),
  }
}
